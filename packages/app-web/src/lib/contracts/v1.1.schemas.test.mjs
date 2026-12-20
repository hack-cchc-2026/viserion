import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  alternativeProposalSchema,
  auditLogResponseSchema,
  decisionSequenceSchema,
  deliveryCommitmentSchema,
  purchaseOrderLineSchema,
  readinessEvaluationSchema,
  receiptSchema,
  resetWorksiteRequestSchema,
  worksiteSnapshotSchema,
} from "./v1.1.schemas.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mocksDir = path.resolve(
  __dirname,
  "../../../../db/src/contracts/mocks/caso-cero-ptab",
);

function loadMock(filename) {
  return JSON.parse(readFileSync(path.join(mocksDir, filename), "utf8"));
}

test("los 6 mocks JSON del caso cero (P-TAB) cumplen el contrato v1.1", () => {
  const obra = worksiteSnapshotSchema.parse(loadMock("01-obra-cargada.json"));
  assert.equal(obra.workId, "OBRA-CASO-CERO");
  assert.equal(obra.planVersion, 1);
  assert.equal(obra.plan.length, 4);

  const faltante = readinessEvaluationSchema.parse(
    loadMock("02-faltante-por-bloque.json"),
  );
  assert.equal(faltante.physicalStockOnHand, 0);
  assert.equal(faltante.totalShortageQuantity, 50);
  assert.deepEqual(faltante.materials, []);

  const compromiso = deliveryCommitmentSchema.parse(
    loadMock("03-respuesta-interpretada.json"),
  );
  assert.equal(compromiso.tranches.length, 2);
  assert.equal(compromiso.tranches[0]?.time, null);

  const propuesta = alternativeProposalSchema.parse(
    loadMock("04-propuesta.json"),
  );
  assert.equal(propuesta.recommendedFrontId, "F-P6");

  const decisiones = decisionSequenceSchema.parse(loadMock("05-decision.json"));
  assert.equal(decisiones.decisions.length, 3);
  assert.equal(decisiones.decisions[1]?.resultingPlanVersion, 1);
  assert.equal(decisiones.decisions[2]?.resultingPlanVersion, 2);

  const registro = auditLogResponseSchema.parse(
    loadMock("06-evento-registro.json"),
  );
  assert.equal(registro.currentPlanVersion, 2);
  assert.equal(registro.agentPaused, true);
});

test("descripción técnica por requerimiento acepta texto, null y legado sin campo", () => {
  const obra = structuredClone(loadMock("01-obra-cargada.json"));
  obra.requirements[0].technicalDescription = "Placa ST 12.5 mm 1.20 × 2.40 m";
  obra.requirements[1].technicalDescription = null;
  const parsed = worksiteSnapshotSchema.parse(obra);

  assert.equal(parsed.requirements[0].technicalDescription, "Placa ST 12.5 mm 1.20 × 2.40 m");
  assert.equal(parsed.requirements[1].technicalDescription, null);
  assert.equal(parsed.requirements[0].requirementId, "REQ-PTAB-PLANCHAS");
  assert.equal(parsed.plan[0].requirementId, "REQ-PTAB-PLANCHAS");

  const legacySnapshot = structuredClone(loadMock("01-obra-cargada.json"));
  legacySnapshot.requirements.forEach((requirement) => delete requirement.technicalDescription);
  const legacy = worksiteSnapshotSchema.parse(legacySnapshot);
  assert.equal(legacy.requirements[0].technicalDescription, null);
});

test("valida el proveedor adaptado y conserva la línea sin proveedor de compra", () => {
  const withSupplier = purchaseOrderLineSchema.parse({
    workId: "OBRA-TEST", orderId: "OC-1", orderStatus: "aprobada", lineId: "OC-1-L1",
    materialId: "MAT-1", unit: "plancha", supplierId: "PROV-1", supplierName: "Distribuidora Sintética",
    executorId: "ACT-SUB", deadlineOwnerId: "ACT-TERRENO", ordered: 20, received: 0,
    allocations: [{ requirementId: "REQ-1", quantity: 10 }],
  });
  const withoutSupplier = purchaseOrderLineSchema.parse({
    workId: "OBRA-TEST", orderId: null, orderStatus: "sin_oc", lineId: null,
    materialId: "MAT-2", unit: "kg", supplierId: null, supplierName: null,
    executorId: "ACT-SUB", deadlineOwnerId: "ACT-TERRENO", ordered: 0, received: 0,
    allocations: [],
  });

  assert.equal(withSupplier.supplierName, "Distribuidora Sintética");
  assert.equal(withoutSupplier.supplierName, null);
});

test("bloqueo HU-1: rechaza una fila que apunta a otra obra", () => {
  const obra = structuredClone(loadMock("01-obra-cargada.json"));
  obra.plan[0] = { ...obra.plan[0], workId: "OBRA-EXTERNA" };

  const result = worksiteSnapshotSchema.safeParse(obra);
  assert.equal(result.success, false);
});

test("bloqueo origen exclusivo: rechaza recepción con ambos orígenes o sin origen", () => {
  const withBoth = receiptSchema.safeParse({
    workId: "OBRA-CASO-CERO",
    deliveryId: "GD-9999",
    materialId: "MAT-PERFIL-MET",
    unit: "perfil",
    quantity: 10,
    date: "2026-12-20",
    time: "10:00",
    lineId: "OC-1038-L1",
    noticeId: "AV-01",
  });
  assert.equal(withBoth.success, false);

  const withNeither = receiptSchema.safeParse({
    workId: "OBRA-CASO-CERO",
    deliveryId: "GD-9998",
    materialId: "MAT-PERFIL-MET",
    unit: "perfil",
    quantity: 10,
    date: "2026-12-20",
    time: "10:00",
    lineId: null,
    noticeId: null,
  });
  assert.equal(withNeither.success, false);
});

test("bloqueo RN7: distingue stock desconocido (null) de cero observado (0)", () => {
  const obra = structuredClone(loadMock("01-obra-cargada.json"));
  obra.inventory[0] = { ...obra.inventory[0], onHand: null };

  const parsed = worksiteSnapshotSchema.parse(obra);
  assert.equal(parsed.inventory[0]?.onHand, null);
  assert.equal(parsed.inventory[1]?.onHand, 380);
});

test("demanda simultánea: valida déficit conjunto y exige reparto pendiente de terreno", () => {
  const evaluacion = loadMock("02-faltante-por-bloque.json");
  evaluacion.shortages = [];
  evaluacion.totalShortageQuantity = 20;
  evaluacion.concurrentDemands = [{
    requirementId: "REQ-PTAB-PLANCHAS",
    materialId: "MAT-PLANCHA-YC",
    unit: "plancha",
    date: "2026-12-28",
    startTime: "08:00",
    assignmentIds: ["TB3", "TB4"],
    requiredQuantity: 50,
    availableQuantity: 30,
    shortageQuantity: 20,
    allocationStatus: "pendiente_terreno",
  }];
  assert.equal(readinessEvaluationSchema.parse(evaluacion).concurrentDemands[0].shortageQuantity, 20);
  evaluacion.concurrentDemands[0].allocationStatus = "asignado_automaticamente";
  assert.equal(readinessEvaluationSchema.safeParse(evaluacion).success, false);
});

test("bloqueo reinicio sin permiso: solo el rol admin puede reiniciar la obra", () => {
  const denied = resetWorksiteRequestSchema.safeParse({
    workId: "OBRA-CASO-CERO",
    actorId: "ACT-PROV",
    role: "supplier",
    reason: "Intento no autorizado",
  });
  assert.equal(denied.success, false);

  const allowed = resetWorksiteRequestSchema.safeParse({
    workId: "OBRA-CASO-CERO",
    actorId: "ACT-ADMIN",
    role: "admin",
    reason: "Reinicio para ensayo de demo",
  });
  assert.equal(allowed.success, true);
});
