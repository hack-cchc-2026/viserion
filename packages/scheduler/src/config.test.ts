import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_REQUEST_TIMEOUT_MS, loadSchedulerConfig } from "./config.ts";

const validEnv: NodeJS.ProcessEnv = {
  REDIS_URL: "redis://redis:6379/0",
  DAILY_ANALYSIS_URL: "http://web:4820/api/internal/daily-analysis",
  DAILY_ANALYSIS_SERVICE_TOKEN: "synthetic-service-token",
};

test("loads the required service configuration and default timeout", () => {
  assert.deepEqual(loadSchedulerConfig(validEnv), {
    redisUrl: "redis://redis:6379/0",
    dailyAnalysisUrl: "http://web:4820/api/internal/daily-analysis",
    serviceToken: "synthetic-service-token",
    requestTimeoutMs: DEFAULT_REQUEST_TIMEOUT_MS,
  });
});

test("requires a service token and never includes its value in errors", () => {
  const env = { ...validEnv, DAILY_ANALYSIS_SERVICE_TOKEN: "   " };
  assert.throws(() => loadSchedulerConfig(env), (error: Error) => {
    assert.match(error.message, /DAILY_ANALYSIS_SERVICE_TOKEN/);
    assert.doesNotMatch(error.message, /synthetic-service-token/);
    return true;
  });
});

test("rejects unsafe URLs and invalid timeouts", () => {
  assert.throws(() => loadSchedulerConfig({ ...validEnv, REDIS_URL: "https://redis.example" }), /REDIS_URL/);
  assert.throws(() => loadSchedulerConfig({ ...validEnv, DAILY_ANALYSIS_URL: "http://user:pass@web/run" }), /DAILY_ANALYSIS_URL/);
  assert.throws(() => loadSchedulerConfig({ ...validEnv, DAILY_ANALYSIS_TIMEOUT_MS: "0" }), /DAILY_ANALYSIS_TIMEOUT_MS/);
});