import { test } from "node:test";
import assert from "node:assert/strict";
import type { WorksiteSnapshot } from "@reagenda/db/contracts";
import obraCargada from "../../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import { guardarCompromiso } from "../persistencia.ts";
import { currentSupply, evaluateWithSupply } from "./supply.ts";
import { temporaryWorksite } from "./test-support.ts";

const base = obraCargada as WorksiteSnapshot;
const original = base.requirements.find((item) => item.requirementId === "REQ-PTAB-PLANCHAS")!;
const line = base.purchaseOrderLines.find((item) => item.lineId === "OC-1043-L1")!;
const planned = base.plan.find((item) => item.workItemId === "P-TAB" && item.requirementId === original.requirementId)!;

test("una línea asignada a dos requerimientos distribuye una promesa sin duplicar cantidad", async (t) => {
  const db = await temporaryWorksite(t);
  const segundo = { ...original, requirementId: "REQ-PTAB-PLANCHAS-2", materialName: "Planchas adicionales" };
  const obra: WorksiteSnapshot = {
    ...base,
    requirements: [original, segundo],
    purchaseOrderLines: base.purchaseOrderLines.map((item) => item.lineId === line.lineId
      ? { ...item, allocations: [{ requirementId: original.requirementId, quantity: 60 }, { requirementId: segundo.requirementId, quantity: 60 }] }
      : item),
    plan: [
      { ...planned, assignmentId: "TB-PLANCHAS-1", requirementId: original.requirementId, plannedQuantity: 60 },
      { ...planned, assignmentId: "TB-PLANCHAS-2", requirementId: segundo.requirementId, plannedQuantity: 60, startTime: "13:00", endTime: "17:00" },
    ],
  };
  const commitment = {
    contractVersion: "1.1" as const,
    eventId: "EVT-SUPPLY-SPLIT",
    workId: obra.workId,
    revision: obra.revision,
    lineId: line.lineId!,
    materialId: line.materialId,
    supplierId: line.supplierId!,
    original: "120 planchas en dos requerimientos",
    tranches: [{ quantity: 120, unit: line.unit, date: "2026-12-21", time: null }],
    status: "confirmado" as const,
    clarificationReason: null,
    evidence: { ...obra.evidence, source: "chat_interno_proveedor", sourceRecordId: "MSG-SUPPLY-SPLIT", reportedBy: line.supplierId! },
  };
  assert.equal(await guardarCompromiso(db, commitment), "registrada");
  const supply = await currentSupply(db, obra);
  const asignada = supply.filter((item) => item.lineId === line.lineId);
  assert.deepEqual(asignada.map((item) => [item.requirement.requirementId, item.commitment?.tranches[0]?.quantity]), [
    [original.requirementId, 60],
    [segundo.requirementId, 60],
  ]);
  const evaluation = evaluateWithSupply(obra, supply).find((item) => item.workItemId === "P-TAB")!;
  assert.equal(evaluation.totalShortageQuantity, 0);
  assert.equal(evaluation.shortages.reduce((total, block) => total + block.coveredByProjection, 0), 120);
});
