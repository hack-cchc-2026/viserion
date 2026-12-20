import { handleAdminDailyAnalysisRequest } from "@/lib/auth/daily-analysis-handler";
import { readSession } from "@/lib/auth/session";
import { runDailyAnalysisBatch } from "@/lib/daily-analysis/run-batch";

export const maxDuration = 300;

export const POST = async (request: Request) => {
  const { account } = await readSession();
  return handleAdminDailyAnalysisRequest(request, account, runDailyAnalysisBatch);
};
