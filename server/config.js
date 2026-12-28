import { loadEnvFile } from "node:process";
import path from "node:path";

try {
  loadEnvFile();
} catch {
  // 本地没有 .env 时继续使用系统环境变量。
}

function numberFromEnv(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const PORT = numberFromEnv("PORT", 3000);
export const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), "data");
export const DATABASE_PATH = process.env.DATABASE_PATH || path.join(DATA_DIR, "cai.db");
export const IMAGE_DIR = process.env.IMAGE_DIR || path.resolve(process.cwd(), "storage/images");
export const PROMPT_ADMIN_TOKEN = process.env.PROMPT_ADMIN_TOKEN || "";

export const POOL_CONFIG = {
  target: numberFromEnv("POOL_TARGET", 6),
  lowWatermark: numberFromEnv("POOL_LOW_WATERMARK", 3),
  refillPerRun: numberFromEnv("POOL_REFILL_COUNT", 2),
  modelConcurrency: numberFromEnv("POOL_MODEL_CONCURRENCY", 2),
  batchSize: 10,
  batchExpireDays: 7,
  maxAttempts: 3,
};
