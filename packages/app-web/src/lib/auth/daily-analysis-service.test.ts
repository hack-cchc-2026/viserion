import assert from "node:assert/strict";
import { test } from "node:test";
import { authorizeDailyAnalysisService } from "./daily-analysis-service.ts";

test("la guarda de servicio distingue configuración ausente, credencial ausente, inválida y válida", () => {
  assert.deepEqual(authorizeDailyAnalysisService(null, undefined), {
    ok: false,
    status: 503,
    error: "El servicio de análisis diario no está configurado.",
  });
  assert.equal(authorizeDailyAnalysisService(null, "token-local").status, 401);
  assert.equal(authorizeDailyAnalysisService("Bearer equivocado", "token-local").status, 401);
  assert.deepEqual(authorizeDailyAnalysisService("Bearer token-local", "token-local"), { ok: true });
});
