import type { DailyPreventiveAnalysisResponse } from "@reagenda/db/contracts";
import { authorizeDailyAnalysisService } from "./daily-analysis-service.ts";
import {
  dailyPreventiveAnalysisRequestSchema,
  dailyPreventiveAnalysisResponseSchema,
} from "../contracts/v1.1.schemas.ts";

export async function handleDailyAnalysisRequest(
  request: Request,
  options: {
    expectedToken?: string;
    runBatch: () => Promise<DailyPreventiveAnalysisResponse | null>;
  },
): Promise<Response> {
  const authorization = authorizeDailyAnalysisService(request.headers.get("authorization"), options.expectedToken);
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

  const result = await options.runBatch();
  if (!result) return Response.json({ ok: false, error: "El intérprete no está configurado en el servidor." }, { status: 503 });
  return Response.json(dailyPreventiveAnalysisResponseSchema.parse(result));
}
