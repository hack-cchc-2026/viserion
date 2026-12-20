import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dailyPreventiveAnalysisRequestSchema,
  dailyPreventiveAnalysisResponseSchema,
} from "./v1.1.schemas.ts";

test("la solicitud diaria solo acepta un objeto vacío", () => {
  assert.deepEqual(dailyPreventiveAnalysisRequestSchema.parse({}), {});
  assert.equal(dailyPreventiveAnalysisRequestSchema.safeParse({ actorId: "ACT-ADMIN" }).success, false);
  assert.equal(dailyPreventiveAnalysisRequestSchema.safeParse({ role: "admin" }).success, false);
  assert.equal(dailyPreventiveAnalysisRequestSchema.safeParse({ workId: "P-TAB" }).success, false);
  assert.equal(dailyPreventiveAnalysisRequestSchema.safeParse([]).success, false);
});

test("la respuesta diaria valida los resultados y la aplicabilidad P-TAB por obra", () => {
  const response = {
    results: [
      { workId: "OBRA-A", status: "completed", ptabDispatch: "not_applicable" },
      { workId: "OBRA-B", status: "paused", ptabDispatch: "paused" },
      { workId: "OBRA-C", status: "failed", ptabDispatch: "failed" },
    ],
  };

  assert.deepEqual(dailyPreventiveAnalysisResponseSchema.parse(response), response);
  assert.equal(dailyPreventiveAnalysisResponseSchema.safeParse({ results: [{ workId: "", status: "completed", ptabDispatch: "completed" }] }).success, false);
  assert.equal(dailyPreventiveAnalysisResponseSchema.safeParse({ results: [{ workId: "OBRA-A", status: "unknown", ptabDispatch: "completed" }] }).success, false);
  assert.equal(dailyPreventiveAnalysisResponseSchema.safeParse({ results: [{ workId: "OBRA-A", status: "completed", ptabDispatch: "unknown" }] }).success, false);
  assert.equal(dailyPreventiveAnalysisResponseSchema.safeParse({ results: [], actorId: "ACT-ADMIN" }).success, false);
});