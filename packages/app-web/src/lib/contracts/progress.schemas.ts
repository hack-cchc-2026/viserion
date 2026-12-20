import { z } from "zod";

export const dailyProgressRequestSchema = z.object({
  reportDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lines: z.array(z.object({
    assignmentId: z.string().min(1),
    executedQuantity: z.number().finite().nonnegative(),
    laborHours: z.number().finite().nonnegative(),
  })).min(1),
});

const dailyProgressSummarySchema = z.object({
  workItemId: z.string().min(1),
  totalQuantity: z.number().nonnegative(),
  progress: z.number().min(0).max(100).nullable(),
  plannedToDate: z.number().nonnegative().nullable(),
  plannedProgress: z.number().min(0).max(100).nullable(),
  deviation: z.number().nullable(),
  executedQuantity: z.number().nonnegative().nullable(),
  remainingTotalQuantity: z.number().nonnegative().nullable(),
  expectedConsumptionRemaining: z.number().nonnegative().nullable(),
  dailyPlannedQuantity: z.number().nonnegative(),
  dailyExecutedQuantity: z.number().nonnegative().nullable(),
  dailyRemainingQuantity: z.number().nullable(),
  reportedForDate: z.boolean(),
  lastReportDate: z.string().nullable(),
});

export const dailyProgressResponseSchema = z.object({
  reportId: z.string().min(1),
  summaries: z.array(dailyProgressSummarySchema),
});
