import type { DailyPreventiveAnalysisResponse } from "@reagenda/db/contracts";
import { authorizeDailyAnalysisAdmin } from "./daily-analysis-admin.ts";
import { authorizeDailyAnalysisService } from "./daily-analysis-service.ts";
import type { SessionAccount } from "./session";
import { summarizeDailyAnalysis } from "../daily-analysis/summarize.ts";
import type { RunBatch } from "../daily-analysis/run-batch.type.ts";
import {
  dailyPreventiveAnalysisRequestSchema,
  dailyPreventiveAnalysisResponseSchema,
} from "../contracts/v1.1.schemas.ts";

const handleAuthorizedDailyAnalysis = async (
  request: Request,
  authorization: ReturnType<typeof authorizeDailyAnalysisService> | ReturnType<typeof authorizeDailyAnalysisAdmin>,
  runBatch: RunBatch,
  present: (result: DailyPreventiveAnalysisResponse) => unknown,
): Promise<Response> => {
  if (!authorization.ok) {
    return Response.json({ ok: false, error: authorization.error }, { status: authorization.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "El cuerpo debe ser JSON válido." }, { status: 400 });
  }
  if (!dailyPreventiveAnalysisRequestSchema.safeParse(body).success) {
    return Response.json({ ok: false, error: "El cuerpo de la solicitud no es válido." }, { status: 400 });
  }

  const result = await runBatch();
  if (!result) return Response.json({ ok: false, error: "El intérprete no está configurado en el servidor." }, { status: 503 });
  return Response.json(present(dailyPreventiveAnalysisResponseSchema.parse(result)));
};

export const handleDailyAnalysisRequest = (
  request: Request,
  { expectedToken, runBatch }: { expectedToken?: string; runBatch: RunBatch },
) => handleAuthorizedDailyAnalysis(
  request,
  authorizeDailyAnalysisService(request.headers.get("authorization"), expectedToken),
  runBatch,
  (result) => result,
);

export const handleAdminDailyAnalysisRequest = (
  request: Request,
  account: SessionAccount | null,
  runBatch: RunBatch,
) => handleAuthorizedDailyAnalysis(
  request,
  authorizeDailyAnalysisAdmin(account, request.headers.get("origin")),
  runBatch,
  summarizeDailyAnalysis,
);
