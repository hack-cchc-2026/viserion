import { z } from "zod";

const total = z.number().int().nonnegative();

export const adminDailyAnalysisResponseSchema = z.strictObject({
  completed: total,
  paused: total,
  failed: total,
});
