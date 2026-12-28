import express from "express";
import { timingSafeEqual } from "node:crypto";
import { IMAGE_DIR, PORT, PROMPT_ADMIN_TOKEN } from "./config.js";
import { getWeather } from "./weather.js";
import { getPromptSetting } from "./store.js";
import { claimAndServe, ensureStock, getPoolStatus, initPool, updatePrompt } from "./pool.js";

const app = express();
const MEALS = ["早餐", "午餐", "下午水果加餐", "晚餐"];

app.use(express.json({ limit: "1mb" }));
app.use("/generated", express.static(IMAGE_DIR, { maxAge: "30d", immutable: true }));

function clampCount(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(10, Math.round(parsed)) : fallback;
}

function tokensMatch(expected, provided) {
  const left = Buffer.from(String(expected));
  const right = Buffer.from(String(provided));
  return left.length === right.length && timingSafeEqual(left, right);
}

function readAdminToken(request) {
  const header = request.headers.authorization || "";
  if (header.startsWith("Bearer ")) return header.slice(7).trim();
  return typeof request.body?.token === "string" ? request.body.token : "";
}

function isLocalRequest(request) {
  const address = request.socket.remoteAddress || "";
  const loopback = address === "127.0.0.1" || address === "::1" || address === "::ffff:127.0.0.1";
  return loopback && !request.headers["x-real-ip"] && !request.headers["x-forwarded-for"];
}

app.get("/api/health", (_request, response) => response.json({ ok: true }));

app.get("/api/weather", async (_request, response) => {
  response.json(await getWeather());
});

app.get("/api/settings/prompt", (_request, response) => {
  const setting = getPromptSetting();
  response.json({ prompt: setting.prompt, version: setting.version, updatedAt: setting.updatedAt });
});

app.put("/api/settings/prompt", (request, response) => {
  if (!PROMPT_ADMIN_TOKEN) {
    response.status(503).json({ error: "服务端尚未配置 PROMPT_ADMIN_TOKEN" });
    return;
  }
  if (!tokensMatch(PROMPT_ADMIN_TOKEN, readAdminToken(request))) {
    response.status(401).json({ error: "维护口令不正确" });
    return;
  }
  const prompt = typeof request.body?.prompt === "string" ? request.body.prompt.trim() : "";
  if (prompt.length < 20 || prompt.length > 20000) {
    response.status(400).json({ error: "提示词长度需在 20 到 20000 字之间" });
    return;
  }
  const setting = updatePrompt(prompt);
  response.json({ ok: true, version: setting.version, updatedAt: setting.updatedAt });
});

app.get("/api/menu/next", async (request, response) => {
  try {
    const result = await claimAndServe({ count: clampCount(request.query.count, 8) });
    response.json(result);
  } catch (error) {
    response.status(error.status || 502).json({ error: error.message || "菜单获取失败" });
  }
});

app.post("/api/menu/generate", async (request, response) => {
  try {
    const result = await claimAndServe({ count: clampCount(request.body?.count, 8) });
    response.json(result);
  } catch (error) {
    response.status(error.status || 502).json({ error: error.message || "菜单生成失败" });
  }
});

app.post("/api/menu/refresh", async (request, response) => {
  try {
    const meal = typeof request.body?.meal === "string" ? request.body.meal.trim() : "";
    if (meal && !MEALS.includes(meal)) {
      response.status(400).json({ error: "餐次不正确" });
      return;
    }
    const result = await claimAndServe({ count: clampCount(request.body?.count, 2), meal });
    response.json(result);
  } catch (error) {
    response.status(error.status || 502).json({ error: error.message || "餐次刷新失败" });
  }
});

app.get("/api/prewarm/status", (_request, response) => {
  response.json(getPoolStatus());
});

app.post("/api/internal/prewarm", (request, response) => {
  if (!isLocalRequest(request)) {
    response.status(404).json({ error: "Not found" });
    return;
  }
  try {
    const created = ensureStock("daily");
    response.json({ ok: true, created, ...getPoolStatus() });
  } catch (error) {
    response.status(500).json({ error: error.message || "预热失败" });
  }
});

app.use((error, _request, response, _next) => {
  const status = error.status || (error.type === "entity.parse.failed" ? 400 : 500);
  response.status(status).json({ error: error.message || "服务异常" });
});

initPool();

app.listen(PORT, () => {
  console.log(`Baby food planner API listening on http://localhost:${PORT}`);
  try {
    const status = getPoolStatus();
    console.log(`[pool] prompt v${status.promptVersion}, ready=${status.batches.ready}, images=${status.images}`);
  } catch (error) {
    console.error("[pool] status unavailable:", error.message);
  }
});
