import assert from "node:assert/strict";
import { test } from "node:test";
import { authorizeDailyAnalysisService } from "./daily-analysis-service.ts";

test("la guarda de servicio distingue configuración ausente, credencial ausente, inválida y válida", () => {
  assert.deepEqual(authorizeDailyAnalysisService(null, undefined), {
    ok: false,
    status: 503,
    error: "El servicio de análisis diario no está configurado.",
  });
  const missing = authorizeDailyAnalysisService(null, "token-local");
  assert.equal(missing.ok ? 200 : missing.status, 401);
  const invalid = authorizeDailyAnalysisService("Bearer equivocado", "token-local");
  assert.equal(invalid.ok ? 200 : invalid.status, 401);
  assert.deepEqual(authorizeDailyAnalysisService("Bearer token-local", "token-local"), { ok: true });
});
