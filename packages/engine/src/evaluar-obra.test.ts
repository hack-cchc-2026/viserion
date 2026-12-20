import { test } from "node:test";
import assert from "node:assert/strict";
import type { WorksiteSnapshot } from "../../db/src/contracts/v1.1";
import obraCargada from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import { evaluarObra } from "./evaluar-obra.ts";

const base = obraCargada as WorksiteSnapshot;
const req = base.requirements.find((item) => item.requirementId === "REQ-PTAB-PLANCHAS")!;
const assignment = base.plan.find((item) => item.workItemId === "P-TAB" && item.requirementId === req.requirementId)!;

function casoConDosRequerimientos(): WorksiteSnapshot {
  const segundo = { ...req, requirementId: "REQ-PTAB-PLANCHAS-2", materialName: "Planchas adicionales" };
  const asignaciones = [
    { ...assignment, assignmentId: "EVAL-A", requirementId: req.requirementId, plannedQuantity: 60, date: "2026-12-21", startTime: "08:00", endTime: "12:00" },
    { ...assignment, assignmentId: "EVAL-B", requirementId: segundo.requirementId, plannedQuantity: 60, date: "2026-12-21", startTime: "13:00", endTime: "17:00" },
  ];
  return {
    ...base,
    plan: asignaciones,
    requirements: [req, segundo],
    inventory: base.inventory.map((item) => item.materialId === req.materialId
      ? { ...item, onHand: 100, reserved: [{ assignmentId: "RESERVA-AJENA", quantity: 20 }] }
      : item),
  };
}

test("evaluación por caso comparte el saldo entre requerimientos y protege reservas ajenas", () => {
  const resultado = evaluarObra({ obra: casoConDosRequerimientos(), entregasPorRequerimiento: {} })[0]!;
  assert.equal(resultado.totalShortageQuantity, 40, "100 físicos menos 20 reservados se comparten entre 120 requeridos");
  assert.deepEqual(resultado.shortages.map((bloque) => bloque.assignmentId), ["EVAL-A", "EVAL-B"]);
  assert.equal(resultado.shortages.reduce((total, bloque) => total + bloque.coveredByStock, 0), 80);
});

test("el compromiso futuro del segundo requerimiento completa la cobertura sin volverse stock físico", () => {
  const resultado = evaluarObra({
    obra: casoConDosRequerimientos(),
    entregasPorRequerimiento: { "REQ-PTAB-PLANCHAS-2": [{ disponibleDesde: "2026-12-21T13:00", cantidad: 40 }] },
  })[0]!;
  assert.equal(resultado.totalShortageQuantity, 0);
  assert.equal(resultado.shortages.reduce((total, bloque) => total + bloque.coveredByStock, 0), 80);
  assert.equal(resultado.shortages.reduce((total, bloque) => total + bloque.coveredByProjection, 0), 40);
  assert.equal(resultado.physicalStockOnHand, null, "con varios requerimientos no se atribuye el saldo completo a un solo material");
});

test("dos asignaciones simultáneas sobre el mismo saldo quedan pendientes para terreno", () => {
  const simultaneas = casoConDosRequerimientos();
  simultaneas.requirements = [req];
  simultaneas.plan = simultaneas.plan.map((item) => ({ ...item, requirementId: req.requirementId, date: "2026-12-21", startTime: "08:00" }));
  const resultado = evaluarObra({ obra: simultaneas, entregasPorRequerimiento: {} })[0]!;
  assert.equal(resultado.concurrentDemands?.length, 1);
  assert.equal(resultado.concurrentDemands?.[0]?.allocationStatus, "pendiente_terreno");
  assert.equal(resultado.totalShortageQuantity, 40);
});
