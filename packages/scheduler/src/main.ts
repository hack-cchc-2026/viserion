import { Queue } from "bullmq";
import Redis from "ioredis";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadSchedulerConfig, type SchedulerConfig } from "./config.ts";
import {
  DAILY_ANALYSIS_JOB_NAME,
  DAILY_ANALYSIS_JOB_OPTIONS,
  DAILY_ANALYSIS_QUEUE_NAME,
  type DailyAnalysisJobData,
  registerDailyAnalysisSchedule,
} from "./schedule.ts";
import { createDailyAnalysisWorker, type DailyAnalysisBatchSummary } from "./worker.ts";

function logError(event: string, error: unknown): void {
  console.error(JSON.stringify({
    event,
    errorName: error instanceof Error ? error.name : "UnknownError",
  }));
}

async function closeRedis(connection: Redis): Promise<void> {
  if (connection.status !== "end") await connection.quit();
}

export async function startScheduler(config: SchedulerConfig = loadSchedulerConfig()): Promise<{ close: () => Promise<void> }> {
  const queueConnection = new Redis(config.redisUrl, { maxRetriesPerRequest: null });
  const workerConnection = new Redis(config.redisUrl, { maxRetriesPerRequest: null });
  let queue: Queue<DailyAnalysisJobData, DailyAnalysisBatchSummary, typeof DAILY_ANALYSIS_JOB_NAME> | undefined;
  let worker: ReturnType<typeof createDailyAnalysisWorker> | undefined;

  try {
    queue = new Queue<DailyAnalysisJobData, DailyAnalysisBatchSummary, typeof DAILY_ANALYSIS_JOB_NAME>(
      DAILY_ANALYSIS_QUEUE_NAME,
      { connection: queueConnection, defaultJobOptions: DAILY_ANALYSIS_JOB_OPTIONS },
    );
    queue.on("error", (error) => logError("daily_analysis_queue_error", error));
    await queue.waitUntilReady();
    await registerDailyAnalysisSchedule(queue);

    worker = createDailyAnalysisWorker(workerConnection, config);
    worker.on("error", (error) => logError("daily_analysis_worker_error", error));
    worker.on("failed", (job, error) => {
      console.error(JSON.stringify({
        event: "daily_analysis_job_attempt_failed",
        jobId: job?.id ?? null,
        attemptsMade: job?.attemptsMade ?? null,
        errorName: error.name,
      }));
    });
    await worker.waitUntilReady();

    console.info(JSON.stringify({
      event: "daily_analysis_scheduler_ready",
      queue: DAILY_ANALYSIS_QUEUE_NAME,
    }));

    let closing: Promise<void> | undefined;
    return {
      close: () => {
        closing ??= (async () => {
          const closeResults = await Promise.allSettled([worker!.close(), queue!.close()]);
          const redisResults = await Promise.allSettled([
            closeRedis(workerConnection),
            closeRedis(queueConnection),
          ]);
          const failure = [...closeResults, ...redisResults].find((result) => result.status === "rejected");
          if (failure?.status === "rejected") throw failure.reason;
        })();
        return closing;
      },
    };
  } catch (error) {
    await Promise.allSettled([
      ...(worker ? [worker.close(true)] : []),
      ...(queue ? [queue.close()] : []),
    ]);
    await Promise.allSettled([closeRedis(workerConnection), closeRedis(queueConnection)]);
    throw error;
  }
}

async function main(): Promise<void> {
  const runtime = await startScheduler();
  let stopping = false;
  const shutdown = (signal: NodeJS.Signals) => {
    if (stopping) return;
    stopping = true;
    console.info(JSON.stringify({ event: "daily_analysis_scheduler_stopping", signal }));
    void runtime.close().then(() => {
      console.info(JSON.stringify({ event: "daily_analysis_scheduler_stopped", signal }));
    }).catch((error: unknown) => {
      logError("daily_analysis_scheduler_shutdown_error", error);
      process.exitCode = 1;
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

const entrypoint = process.argv[1] ? resolve(process.argv[1]) : undefined;
if (entrypoint === fileURLToPath(import.meta.url)) {
  void main().catch((error: unknown) => {
    logError("daily_analysis_scheduler_start_error", error);
    process.exitCode = 1;
  });
}