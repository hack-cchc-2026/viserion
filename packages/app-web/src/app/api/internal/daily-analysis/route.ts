import { connection, type NextRequest } from "next/server";
import { handleDailyAnalysisRequest } from "@/lib/auth/daily-analysis-handler";
import { runDailyAnalysisBatch } from "@/lib/daily-analysis/run-batch";

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  await connection();
  return handleDailyAnalysisRequest(request, { runBatch: runDailyAnalysisBatch });
}
