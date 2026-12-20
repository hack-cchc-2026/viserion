export interface SchedulerConfig {
  redisUrl: string;
  dailyAnalysisUrl: string;
  serviceToken: string;
  requestTimeoutMs: number;
}

export const DEFAULT_REQUEST_TIMEOUT_MS = 300_000;

function requiredValue(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key]?.trim();
  if (!value) throw new Error(`${key} is required`);
  return value;
}

function parseRedisUrl(value: string): string {
  try {
    const url = new URL(value);
    if (url.protocol !== "redis:" && url.protocol !== "rediss:") throw new Error();
  } catch {
    throw new Error("REDIS_URL must be an absolute redis:// or rediss:// URL");
  }
  return value;
}

function parseDailyAnalysisUrl(value: string): string {
  try {
    const url = new URL(value);
    if ((url.protocol !== "http:" && url.protocol !== "https:") || url.username || url.password || url.search || url.hash) {
      throw new Error();
    }
  } catch {
    throw new Error("DAILY_ANALYSIS_URL must be an absolute HTTP(S) URL without credentials or query parameters");
  }
  return value;
}

function parseTimeout(value: string | undefined): number {
  if (value === undefined || value.trim() === "") return DEFAULT_REQUEST_TIMEOUT_MS;
  const timeoutMs = Number(value);
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    throw new Error("DAILY_ANALYSIS_TIMEOUT_MS must be a positive integer");
  }
  return timeoutMs;
}

export function loadSchedulerConfig(env: NodeJS.ProcessEnv = process.env): SchedulerConfig {
  return {
    redisUrl: parseRedisUrl(requiredValue(env, "REDIS_URL")),
    dailyAnalysisUrl: parseDailyAnalysisUrl(requiredValue(env, "DAILY_ANALYSIS_URL")),
    serviceToken: requiredValue(env, "DAILY_ANALYSIS_SERVICE_TOKEN"),
    requestTimeoutMs: parseTimeout(env.DAILY_ANALYSIS_TIMEOUT_MS),
  };
}