import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { DATABASE_PATH, POOL_CONFIG } from "./config.js";
import { DEFAULT_PROMPT } from "./default-prompt.js";

mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });

const db = new DatabaseSync(DATABASE_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA busy_timeout = 3000;");
db.exec(`
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS menu_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prompt_version INTEGER NOT NULL,
  menu_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ready',
  source TEXT NOT NULL DEFAULT 'prewarm',
  created_at TEXT NOT NULL,
  claimed_at TEXT,
  expires_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_menu_batches_pool ON menu_batches(status, prompt_version, created_at);
CREATE TABLE IF NOT EXISTS prewarm_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prompt_version INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  attempts INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TEXT NOT NULL,
  started_at TEXT,
  finished_at TEXT,
  lease_until TEXT
);
CREATE TABLE IF NOT EXISTS image_assets (
  image_key TEXT PRIMARY KEY,
  emoji TEXT NOT NULL,
  path TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`);

const nowIso = () => new Date().toISOString();
const plusDaysIso = (days) => new Date(Date.now() + days * 86400000).toISOString();

export function getPromptSetting() {
  const promptRow = db.prepare("SELECT value, updated_at FROM settings WHERE key = 'prompt'").get();
  if (!promptRow) {
    const now = nowIso();
    db.prepare("INSERT INTO settings (key, value, updated_at) VALUES ('prompt', ?, ?)").run(DEFAULT_PROMPT, now);
    db.prepare("INSERT INTO settings (key, value, updated_at) VALUES ('prompt_version', '1', ?) ON CONFLICT(key) DO NOTHING").run(now);
    return { prompt: DEFAULT_PROMPT, version: 1, updatedAt: now };
  }
  const versionRow = db.prepare("SELECT value FROM settings WHERE key = 'prompt_version'").get();
  return { prompt: promptRow.value, version: Number(versionRow?.value || 1), updatedAt: promptRow.updated_at };
}

export function setPromptSetting(prompt) {
  const current = getPromptSetting();
  const nextVersion = current.version + 1;
  const now = nowIso();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("UPDATE settings SET value = ?, updated_at = ? WHERE key = 'prompt'").run(prompt, now);
    db.prepare("INSERT INTO settings (key, value, updated_at) VALUES ('prompt_version', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").run(String(nextVersion), now);
    db.prepare("UPDATE menu_batches SET status = 'stale' WHERE status = 'ready' AND prompt_version <> ?").run(nextVersion);
    db.prepare("UPDATE prewarm_jobs SET status = 'cancelled', finished_at = ? WHERE status IN ('queued', 'running') AND prompt_version <> ?").run(now, nextVersion);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return { prompt, version: nextVersion, updatedAt: now };
}

export function insertBatch({ promptVersion, items }) {
  const now = nowIso();
  const info = db.prepare(
    "INSERT INTO menu_batches (prompt_version, menu_json, status, source, created_at, expires_at) VALUES (?, ?, 'ready', 'prewarm', ?, ?)",
  ).run(promptVersion, JSON.stringify(items), now, plusDaysIso(POOL_CONFIG.batchExpireDays));
  return Number(info.lastInsertRowid);
}

export function claimReadyBatch(promptVersion) {
  const now = nowIso();
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db.prepare(
      "SELECT id, menu_json FROM menu_batches WHERE status = 'ready' AND prompt_version = ? AND (expires_at IS NULL OR expires_at > ?) ORDER BY created_at ASC, id ASC LIMIT 1",
    ).get(promptVersion, now);
    if (!row) {
      db.exec("COMMIT");
      return null;
    }
    db.prepare("UPDATE menu_batches SET status = 'claimed', claimed_at = ? WHERE id = ?").run(now, row.id);
    db.exec("COMMIT");
    return { id: row.id, menu: JSON.parse(row.menu_json) };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function countBatchesByStatus(promptVersion) {
  const rows = db.prepare("SELECT status, COUNT(*) AS count FROM menu_batches WHERE prompt_version = ? GROUP BY status").all(promptVersion);
  const counts = { ready: 0, claimed: 0, stale: 0 };
  for (const row of rows) counts[row.status] = Number(row.count);
  return counts;
}

export function recentDishNames(promptVersion, batchLimit = 12) {
  const rows = db.prepare(
    "SELECT menu_json FROM menu_batches WHERE prompt_version = ? AND status IN ('ready', 'claimed') ORDER BY created_at DESC, id DESC LIMIT ?",
  ).all(promptVersion, batchLimit);
  const names = [];
  for (const row of rows) {
    try {
      const items = JSON.parse(row.menu_json);
      for (const item of items) {
        if (!item?.name) continue;
        const mainIngredients = Array.isArray(item.ingredients) ? item.ingredients.slice(0, 2).join("、") : "";
        const label = mainIngredients ? `${item.name}（${mainIngredients}）` : item.name;
        if (!names.includes(label)) names.push(label);
      }
    } catch {
      // 单条历史数据损坏时忽略，不影响后续生成。
    }
  }
  return names.slice(0, 60);
}

export function createJob(promptVersion) {
  const info = db.prepare("INSERT INTO prewarm_jobs (prompt_version, status, created_at) VALUES (?, 'queued', ?)").run(promptVersion, nowIso());
  return Number(info.lastInsertRowid);
}

export function countActiveJobs(promptVersion) {
  const row = db.prepare("SELECT COUNT(*) AS count FROM prewarm_jobs WHERE prompt_version = ? AND status IN ('queued', 'running')").get(promptVersion);
  return Number(row.count);
}

export function countJobsByStatus(promptVersion) {
  const rows = db.prepare("SELECT status, COUNT(*) AS count FROM prewarm_jobs WHERE prompt_version = ? GROUP BY status").all(promptVersion);
  const counts = { queued: 0, running: 0, done: 0, failed: 0, cancelled: 0 };
  for (const row of rows) counts[row.status] = Number(row.count);
  return counts;
}

export function claimNextQueuedJob() {
  const now = nowIso();
  const leaseUntil = new Date(Date.now() + 10 * 60000).toISOString();
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db.prepare("SELECT * FROM prewarm_jobs WHERE status = 'queued' ORDER BY created_at ASC, id ASC LIMIT 1").get();
    if (!row) {
      db.exec("COMMIT");
      return null;
    }
    db.prepare("UPDATE prewarm_jobs SET status = 'running', attempts = attempts + 1, started_at = ?, lease_until = ? WHERE id = ?").run(now, leaseUntil, row.id);
    db.exec("COMMIT");
    return { ...row, attempts: Number(row.attempts) + 1, started_at: now };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function finishJob(id, status, errorMessage = null) {
  db.prepare("UPDATE prewarm_jobs SET status = ?, error_message = ?, finished_at = ? WHERE id = ?").run(status, errorMessage, nowIso(), id);
}

export function requeueJob(id, errorMessage) {
  db.prepare("UPDATE prewarm_jobs SET status = 'queued', error_message = ?, lease_until = NULL WHERE id = ?").run(errorMessage, id);
}

export function resetOrphanedJobs() {
  db.prepare("UPDATE prewarm_jobs SET status = 'queued', lease_until = NULL WHERE status = 'running'").run();
}

export function latestJobError(promptVersion) {
  const row = db.prepare(
    "SELECT error_message FROM prewarm_jobs WHERE prompt_version = ? AND error_message IS NOT NULL AND error_message <> '' ORDER BY id DESC LIMIT 1",
  ).get(promptVersion);
  return row?.error_message || null;
}

export function upsertImageAsset({ key, emoji, path: assetPath }) {
  db.prepare(
    "INSERT INTO image_assets (image_key, emoji, path, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(image_key) DO UPDATE SET emoji = excluded.emoji, path = excluded.path, updated_at = excluded.updated_at",
  ).run(key, emoji, assetPath, nowIso());
}

export function countImageAssets() {
  const row = db.prepare("SELECT COUNT(*) AS count FROM image_assets").get();
  return Number(row.count);
}
