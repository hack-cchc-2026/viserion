import { UnrecoverableError, Worker } from "bullmq";
import type Redis from "ioredis";
import type { SchedulerConfig } from "./config.ts";
import {
  DAILY_ANALYSIS_JOB_NAME,
  DAILY_ANALYSIS_QUEUE_NAME,
  type DailyAnalysisJobData,
} from "./schedule.ts";

export type DailyAnalysisWorkStatus = "completed" | "paused" | "failed";

export interface DailyAnalysisWorkResult {
  workId: string;
  status: DailyAnalysisWorkStatus;
}

export interface DailyAnalysisBatchSummary {
  results: DailyAnalysisWorkResult[];
  completed: number;
  paused: number;
  failed: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBatchSummary(value: unknown): DailyAnalysisBatchSummary {
  if (!isRecord(value) || !Array.isArray(value.results)) {
    throw new UnrecoverableError("Daily analysis response has an invalid shape");
  }

  const results = value.results.map((result): DailyAnalysisWorkResult => {
    if (
      !isRecord(result)
      || typeof result.workId !== "string"
      || (result.status !== "completed" && result.status !== "paused" && result.status !== "failed")
    ) {
      throw new UnrecoverableError("Daily analysis response has an invalid work result");
    }
    return { workId: result.workId, status: result.status };
  });

  return {
    results,
    completed: results.filter(({ status }) => status === "completed").length,
    paused: results.filter(({ status }) => status === "paused").length,
    failed: results.filter(({ status }) => status === "failed").length,
  };
}

export async function postDailyAnalysisBatch(
  config: SchedulerConfig,
  fetcher: typeof fetch = fetch,
): Promise<DailyAnalysisBatchSummary> {
  const response = await fetcher(config.dailyAnalysisUrl, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.serviceToken}`,
      "content-type": "application/json",
    },
    body: "{}",
    signal: AbortSignal.timeout(config.requestTimeoutMs),
    redirect: "manual",
  });

  if (response.status === 408 || response.status === 429 || response.status >= 500) {
    throw new Error(`Daily analysis endpoint returned a transient HTTP ${response.status}`);
  }

  if (!response.ok) {
    throw new UnrecoverableError(`Daily analysis endpoint returned non-retryable HTTP ${response.status}`);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new UnrecoverableError("Daily analysis endpoint returned invalid JSON");
  }

  return parseBatchSummary(body);
}

export function createDailyAnalysisWorker(
  connection: Redis,
  config: SchedulerConfig,
  fetcher: typeof fetch = fetch,
  log: (message: string) => void = (message) => console.info(message),
): Worker<DailyAnalysisJobData, DailyAnalysisBatchSummary, typeof DAILY_ANALYSIS_JOB_NAME> {
  return new Worker<DailyAnalysisJobData, DailyAnalysisBatchSummary, typeof DAILY_ANALYSIS_JOB_NAME>(
    DAILY_ANALYSIS_QUEUE_NAME,
    async (job) => {
      const summary = await postDailyAnalysisBatch(config, fetcher);
      log(JSON.stringify({ event: "daily_analysis_batch_completed", jobId: job.id, ...summary }));
      return summary;
    },
    { connection, concurrency: 1 },
  );
}