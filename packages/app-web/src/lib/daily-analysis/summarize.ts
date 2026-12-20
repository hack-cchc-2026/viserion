import type { DailyPreventiveAnalysisResponse } from "@reagenda/db/contracts";
import { adminDailyAnalysisResponseSchema } from "../contracts/admin-daily-analysis.schemas.ts";

export const summarizeDailyAnalysis = ({ results }: DailyPreventiveAnalysisResponse) => {
  const totals = { completed: 0, paused: 0, failed: 0 };
  for (const { status } of results) totals[status] += 1;
  return adminDailyAnalysisResponseSchema.parse(totals);
};
