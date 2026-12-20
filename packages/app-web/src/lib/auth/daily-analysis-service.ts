import "server-only";
import { timingSafeEqual } from "node:crypto";

export type DailyAnalysisAuthorization =
  | { ok: true }
  | { ok: false; status: 401 | 503; error: string };

export function authorizeDailyAnalysisService(
  authorization: string | null,
  expectedToken = process.env.DAILY_ANALYSIS_SERVICE_TOKEN,
): DailyAnalysisAuthorization {
  if (!expectedToken?.trim()) {
    return { ok: false, status: 503, error: "El servicio de análisis diario no está configurado." };
  }
  const match = authorization?.match(/^Bearer ([^\s]+)$/i);
  if (!match) return { ok: false, status: 401, error: "Credencial de servicio inválida." };
  const provided = Buffer.from(match[1]!, "utf8");
  const expected = Buffer.from(expectedToken, "utf8");
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return { ok: false, status: 401, error: "Credencial de servicio inválida." };
  }
  return { ok: true };
}
