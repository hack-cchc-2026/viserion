import type { JobSchedulerTemplateOptions, RepeatOptions } from "bullmq";

export const DAILY_ANALYSIS_QUEUE_NAME = "daily-preventive-analysis";
export const DAILY_ANALYSIS_JOB_NAME = "run-daily-analysis-batch";
export const DAILY_ANALYSIS_SCHEDULER_ID = "daily-analysis-07-america-santiago";
export const DAILY_ANALYSIS_CRON = "0 0 7 * * *";
export const DAILY_ANALYSIS_TIMEZONE = "America/Santiago";

export interface DailyAnalysisJobData extends Record<string, never> {}

export interface DailyScheduleQueue {
  upsertJobScheduler(
    schedulerId: string,
    repeatOptions: Omit<RepeatOptions, "key">,
    jobTemplate: {
      name: string;
      data: DailyAnalysisJobData;
      opts: JobSchedulerTemplateOptions;
    },
  ): Promise<unknown>;
}

export const DAILY_ANALYSIS_JOB_OPTIONS: JobSchedulerTemplateOptions = {
  attempts: 4,
  backoff: { type: "exponential", delay: 30_000 },
  removeOnComplete: 100,
  removeOnFail: 100,
};

export async function registerDailyAnalysisSchedule(queue: DailyScheduleQueue): Promise<unknown> {
  return queue.upsertJobScheduler(
    DAILY_ANALYSIS_SCHEDULER_ID,
    { pattern: DAILY_ANALYSIS_CRON, tz: DAILY_ANALYSIS_TIMEZONE },
    {
      name: DAILY_ANALYSIS_JOB_NAME,
      data: {},
      opts: DAILY_ANALYSIS_JOB_OPTIONS,
    },
  );
}