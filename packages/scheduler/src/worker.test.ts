import assert from "node:assert/strict";
import { UnrecoverableError } from "bullmq";
import { test } from "node:test";
import type { SchedulerConfig } from "./config.ts";
import { postDailyAnalysisBatch } from "./worker.ts";

const config: SchedulerConfig = {
  redisUrl: "redis://redis:6379/0",
  dailyAnalysisUrl: "http://web:4820/api/internal/daily-analysis",
  serviceToken: "synthetic-service-token",
  requestTimeoutMs: 5_000,
};

test("sends one authenticated empty-body batch and summarizes partial results by work", async () => {
  const fetcher: typeof fetch = async (input, init) => {
    assert.equal(String(input), config.dailyAnalysisUrl);
    assert.equal(init?.method, "POST");
    assert.equal(init?.body, "{}");
    assert.equal(new Headers(init?.headers).get("authorization"), `Bearer ${config.serviceToken}`);
    assert.equal(init?.redirect, "manual");
    assert.ok(init?.signal instanceof AbortSignal);
    return new Response(JSON.stringify({
      results: [
        { workId: "P-TAB", status: "completed" },
        { workId: "OBRA-PAUSADA", status: "paused" },
        { workId: "OBRA-FALLIDA", status: "failed" },
      ],
    }), { status: 200 });
  };

  assert.deepEqual(await postDailyAnalysisBatch(config, fetcher), {
    results: [
      { workId: "P-TAB", status: "completed" },
      { workId: "OBRA-PAUSADA", status: "paused" },
      { workId: "OBRA-FALLIDA", status: "failed" },
    ],
    completed: 1,
    paused: 1,
    failed: 1,
  });
});

test("does not retry transient HTTP failures via an unrecoverable error", async () => {
  for (const status of [408, 429, 500, 503]) {
    await assert.rejects(
      postDailyAnalysisBatch(config, async () => new Response(null, { status })),
      (error: Error) => {
        assert.equal(error instanceof UnrecoverableError, false);
        assert.match(error.message, new RegExp(`HTTP ${status}`));
        return true;
      },
    );
  }
});

test("marks client and redirect responses as non-retryable", async () => {
  for (const status of [302, 400, 401, 403, 422]) {
    await assert.rejects(
      postDailyAnalysisBatch(config, async () => new Response(null, { status })),
      UnrecoverableError,
    );
  }
});

test("does not retry malformed successful responses", async () => {
  for (const response of [
    new Response("not-json", { status: 200 }),
    new Response(JSON.stringify({ results: [{ workId: "P-TAB", status: "unknown" }] }), { status: 200 }),
  ]) {
    await assert.rejects(postDailyAnalysisBatch(config, async () => response), UnrecoverableError);
  }
});

test("leaves network errors retryable", async () => {
  await assert.rejects(
    postDailyAnalysisBatch(config, async () => { throw new TypeError("network unavailable"); }),
    (error: Error) => {
      assert.equal(error instanceof UnrecoverableError, false);
      assert.equal(error.message, "network unavailable");
      return true;
    },
  );
});