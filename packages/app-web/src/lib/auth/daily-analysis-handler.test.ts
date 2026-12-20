import assert from "node:assert/strict";
import { test } from "node:test";
import { handleDailyAnalysisRequest } from "./daily-analysis-handler.ts";

const post = (authorization: string | null, body: string) => new Request("http://localhost/api/internal/daily-analysis", {
  method: "POST",
  headers: { ...(authorization ? { authorization } : {}), "content-type": "application/json" },
  body,
});

test("rechaza credenciales ausentes o inválidas sin ejecutar el lote", async () => {
  let calls = 0;
  const runBatch = async () => { calls += 1; return { results: [] }; };
  const missing = await handleDailyAnalysisRequest(post(null, "{}"), { expectedToken: "token", runBatch });
  const invalid = await handleDailyAnalysisRequest(post("Bearer wrong", "{}"), { expectedToken: "token", runBatch });
  assert.equal(missing.status, 401);
  assert.equal(invalid.status, 401);
  assert.equal(calls, 0);
});

test("rechaza identidad enviada por el cliente y ejecuta un lote con credencial válida", async () => {
  let calls = 0;
  const runBatch = async () => { calls += 1; return { results: [{ workId: "OBRA-A", status: "completed" as const, ptabDispatch: "not_applicable" as const }] }; };
  const invalidBody = await handleDailyAnalysisRequest(post("Bearer token", '{"actorId":"ACT-ADMIN"}'), { expectedToken: "token", runBatch });
  assert.equal(invalidBody.status, 400);
  assert.equal(calls, 0);
  const valid = await handleDailyAnalysisRequest(post("Bearer token", "{}"), { expectedToken: "token", runBatch });
  assert.equal(valid.status, 200);
  assert.deepEqual(await valid.json(), { results: [{ workId: "OBRA-A", status: "completed", ptabDispatch: "not_applicable" }] });
  assert.equal(calls, 1);
});
