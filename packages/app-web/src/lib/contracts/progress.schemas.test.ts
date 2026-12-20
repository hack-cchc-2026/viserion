import assert from "node:assert/strict";
import { test } from "node:test";
import { dailyProgressRequestSchema, dailyProgressResponseSchema } from "./progress.schemas.ts";

test("la API S7 valida un parte y su respuesta con avance calculado", () => {
  const request = dailyProgressRequestSchema.safeParse({
    reportDate: "2026-12-20",
    lines: [{ assignmentId: "MOL1", executedQuantity: 30, laborHours: 5 }],
  });
  assert.equal(request.success, true);

  const response = dailyProgressResponseSchema.safeParse({
    reportId: "PARTE-OBRA-CASO-CERO-2026-12-20",
    summaries: [{
      workItemId: "P-MOL",
      totalQuantity: 200,
      progress: 65,
      plannedToDate: 140,
      plannedProgress: 70,
      deviation: -10,
      executedQuantity: 130,
      remainingTotalQuantity: 70,
      expectedConsumptionRemaining: 70,
      dailyPlannedQuantity: 40,
      dailyExecutedQuantity: 30,
      dailyRemainingQuantity: 10,
      reportedForDate: true,
      lastReportDate: "2026-12-20",
    }],
  });
  assert.equal(response.success, true);
});

test("la API S7 rechaza cantidades y horas negativas, partes vacíos y fechas mal formadas", () => {
  const invalidParts = [
    { reportDate: "2026-12-20", lines: [] },
    { reportDate: "14-12-2026", lines: [{ assignmentId: "MOL1", executedQuantity: 30, laborHours: 5 }] },
    { reportDate: "2026-12-20", lines: [{ assignmentId: "MOL1", executedQuantity: -1, laborHours: 5 }] },
    { reportDate: "2026-12-20", lines: [{ assignmentId: "MOL1", executedQuantity: 30, laborHours: -1 }] },
  ];
  for (const input of invalidParts) assert.equal(dailyProgressRequestSchema.safeParse(input).success, false);
});
