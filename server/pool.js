import { randomUUID } from "node:crypto";
import { IMAGE_DIR, POOL_CONFIG } from "./config.js";
import { getWeather } from "./weather.js";
import { requestBatch, requestMenu } from "./llm.js";
import { attachLocalImages, ensureImageLibrary } from "./image-library.js";
import {
  claimNextQueuedJob,
  claimReadyBatch,
  countActiveJobs,
  countBatchesByStatus,
  countImageAssets,
  countJobsByStatus,
  createJob,
  finishJob,
  getPromptSetting,
  insertBatch,
  latestJobError,
  recentDishNames,
  requeueJob,
  resetOrphanedJobs,
  setPromptSetting,
  upsertImageAsset,
} from "./store.js";

const MEAL_ORDER = ["早餐", "午餐", "下午水果加餐", "晚餐"];

const ALLOCATIONS = {
  4: { 早餐: 1, 午餐: 1, 下午水果加餐: 1, 晚餐: 1 },
  6: { 早餐: 1, 午餐: 2, 下午水果加餐: 1, 晚餐: 2 },
  8: { 早餐: 2, 午餐: 3, 下午水果加餐: 1, 晚餐: 2 },
  10: { 早餐: 2, 午餐: 4, 下午水果加餐: 1, 晚餐: 3 },
};

let activeWorkers = 0;
let workerScheduled = false;

function makeItemId(index, name) {
  const slug = String(name || "dish").replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 24);
  return `${randomUUID().slice(0, 8)}-${index}-${slug}`;
}

function finalizeItems(items) {
  return attachLocalImages(items).map((item, index) => ({ ...item, id: makeItemId(index, item.name) }));
}

function trimToBatchPlan(items) {
  const plan = ALLOCATIONS[POOL_CONFIG.batchSize] || ALLOCATIONS[10];
  const selected = [];
  for (const meal of MEAL_ORDER) {
    selected.push(...items.filter((item) => item.meal === meal).slice(0, plan[meal] || 0));
  }
  return selected;
}

function validateBatch(items) {
  if (!Array.isArray(items) || items.length < 8) throw new Error("预热批次菜品数量不足");
  for (const meal of MEAL_ORDER) {
    if (!items.some((item) => item.meal === meal)) throw new Error(`预热批次缺少餐次：${meal}`);
  }
  return items;
}

async function generateBatch(promptSetting) {
  const weather = await getWeather();
  const existingNames = recentDishNames(promptSetting.version);
  const raw = await requestBatch({ prompt: promptSetting.prompt, weather, existingNames });
  return validateBatch(trimToBatchPlan(raw));
}

async function generateLiveItems(promptSetting, count, meal) {
  const weather = await getWeather();
  const existingMenu = recentDishNames(promptSetting.version).map((name) => ({ name }));
  const raw = await requestMenu({ prompt: promptSetting.prompt, count, weather, meal, existingMenu });
  if (!raw.length) throw new Error("模型没有返回菜品");
  return finalizeItems(raw);
}

async function runJob(job) {
  try {
    const promptSetting = getPromptSetting();
    if (job.prompt_version !== promptSetting.version) {
      finishJob(job.id, "cancelled");
      return;
    }
    const items = await generateBatch(promptSetting);
    const latest = getPromptSetting();
    if (latest.version !== job.prompt_version) {
      finishJob(job.id, "cancelled");
      return;
    }
    const batchId = insertBatch({ promptVersion: job.prompt_version, items: finalizeItems(items) });
    finishJob(job.id, "done");
    console.log(`[pool] batch ${batchId} ready (${items.length} dishes)`);
  } catch (error) {
    const message = error?.message || "生成失败";
    console.error(`[pool] job ${job.id} failed: ${message}`);
    if (job.attempts < POOL_CONFIG.maxAttempts) requeueJob(job.id, message);
    else finishJob(job.id, "failed", message);
  }
}

function scheduleWorker() {
  if (workerScheduled) return;
  workerScheduled = true;
  setImmediate(() => {
    workerScheduled = false;
    runWorkers();
  });
}

function runWorkers() {
  while (activeWorkers < POOL_CONFIG.modelConcurrency) {
    const job = claimNextQueuedJob();
    if (!job) break;
    activeWorkers += 1;
    runJob(job)
      .catch((error) => console.error("[pool] worker crashed:", error))
      .finally(() => {
        activeWorkers -= 1;
        scheduleWorker();
      });
  }
}

export function ensureStock(mode = "low") {
  const { version } = getPromptSetting();
  const ready = countBatchesByStatus(version).ready;
  const active = countActiveJobs(version);
  const total = ready + active;
  let create = 0;
  if (mode === "low") {
    if (total < POOL_CONFIG.lowWatermark) {
      create = Math.min(POOL_CONFIG.refillPerRun, POOL_CONFIG.target - total);
    }
  } else {
    create = Math.max(0, POOL_CONFIG.target - total);
  }
  for (let index = 0; index < create; index += 1) createJob(version);
  if (create > 0) scheduleWorker();
  return create;
}

function selectItems(items, count, meal) {
  const normalizedCount = Math.max(1, Math.min(10, Number(count) || 4));
  if (meal) {
    return items.filter((item) => item.meal === meal).slice(0, Math.max(1, Math.min(normalizedCount, 6)));
  }
  const plan = ALLOCATIONS[normalizedCount];
  if (!plan) return items.slice(0, normalizedCount);
  const selected = [];
  for (const mealName of MEAL_ORDER) {
    selected.push(...items.filter((item) => item.meal === mealName).slice(0, plan[mealName] || 0));
  }
  if (selected.length < normalizedCount) {
    for (const item of items) {
      if (selected.length >= normalizedCount) break;
      if (!selected.includes(item)) selected.push(item);
    }
  }
  return selected.slice(0, normalizedCount);
}

export async function claimAndServe({ count = 8, meal = "" } = {}) {
  const promptSetting = getPromptSetting();
  const batch = claimReadyBatch(promptSetting.version);
  let source = "pool";
  let items;
  if (batch) {
    items = batch.menu;
  } else {
    source = "live";
    items = await generateLiveItems(promptSetting, count, meal);
  }
  const normalizedCount = Math.max(1, Math.min(10, Number(count) || 4));
  const menu = source === "live"
    ? (meal ? items.filter((item) => item.meal === meal).slice(0, normalizedCount) : items.slice(0, normalizedCount))
    : selectItems(items, count, meal);
  setImmediate(() => {
    try {
      ensureStock("low");
    } catch (error) {
      console.error("[pool] low-watermark refill failed:", error);
    }
  });
  return { menu, source, batchId: batch?.id ?? null, promptVersion: promptSetting.version };
}

export function updatePrompt(prompt) {
  const setting = setPromptSetting(prompt);
  ensureStock("prompt");
  return setting;
}

export function initPool() {
  const assets = ensureImageLibrary(IMAGE_DIR);
  for (const asset of assets) upsertImageAsset(asset);
  resetOrphanedJobs();
  ensureStock("boot");
  return { images: assets.length };
}

export function getPoolStatus() {
  const setting = getPromptSetting();
  return {
    promptVersion: setting.version,
    promptUpdatedAt: setting.updatedAt,
    batches: countBatchesByStatus(setting.version),
    jobs: countJobsByStatus(setting.version),
    lastError: latestJobError(setting.version),
    images: countImageAssets(),
    config: {
      target: POOL_CONFIG.target,
      lowWatermark: POOL_CONFIG.lowWatermark,
      refillPerRun: POOL_CONFIG.refillPerRun,
      modelConcurrency: POOL_CONFIG.modelConcurrency,
      batchSize: POOL_CONFIG.batchSize,
    },
  };
}
