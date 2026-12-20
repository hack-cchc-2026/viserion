import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DAILY_ANALYSIS_CRON,
  DAILY_ANALYSIS_JOB_NAME,
  DAILY_ANALYSIS_JOB_OPTIONS,
  DAILY_ANALYSIS_SCHEDULER_ID,
  DAILY_ANALYSIS_TIMEZONE,
  registerDailyAnalysisSchedule,
  type DailyScheduleQueue,
} from "./schedule.ts";

test("upserts one stable daily scheduler with a single batch job", async () => {
  const calls: Parameters<DailyScheduleQueue["upsertJobScheduler"]>[] = [];
  const queue: DailyScheduleQueue = {
    async upsertJobScheduler(...args) {
      calls.push(args);
      return undefined;
    },
  };

  await registerDailyAnalysisSchedule(queue);
  await registerDailyAnalysisSchedule(queue);

  assert.equal(calls.length, 2);
  assert.deepEqual(calls.map(([schedulerId]) => schedulerId), [DAILY_ANALYSIS_SCHEDULER_ID, DAILY_ANALYSIS_SCHEDULER_ID]);
  assert.deepEqual(calls[0]?.[1], { pattern: DAILY_ANALYSIS_CRON, tz: DAILY_ANALYSIS_TIMEZONE });
  assert.deepEqual(calls[0]?.[2], {
    name: DAILY_ANALYSIS_JOB_NAME,
    data: {},
    opts: DAILY_ANALYSIS_JOB_OPTIONS,
  });
});