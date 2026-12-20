import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, "../..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/") && context.parentURL?.startsWith("file:")) {
      const base = path.resolve(srcDir, specifier.slice(2));
      for (const candidate of [`${base}.ts`, path.join(base, "index.ts")]) {
        if (existsSync(candidate)) return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const { toWorkItemCard } = await import("./[workId]/_components/work-item-view.ts");

const block = (requirementId, materialId, shortageQuantity, coveredByStock = 0) => ({
  assignmentId: `A-${requirementId}`,
  activityId: "ACT-TEST",
  frontId: "F-TEST",
  crewId: "CREW-SUB",
  date: "2026-12-24",
  startTime: "08:00",
  endTime: "12:00",
  requirementId,
  materialId,
  unit: "m2",
  requiredQuantity: 10,
  coveredByStock,
  coveredByProjection: 0,
  shortageQuantity,
});

test("adapta varios materiales sin mezclar unidades y conserva proveedor, responsable y null", () => {
  const evaluation = {
    contractVersion: "1.1",
    workId: "OBRA-TEST",
    workItemId: "P-TEST",
    revision: 2,
    evaluatedAt: "2026-12-20T08:00:00-03:00",
    readiness: "por_verificar",
    progress: null,
    deviation: null,
    physicalStockOnHand: null,
    totalShortageQuantity: 10,
    shortages: [block("REQ-CER", "MAT-CER", 10)],
    concurrentDemands: [],
    restrictions: [],
    materials: [
      {
        requirementId: "REQ-CER",
        materialId: "MAT-CER",
        materialName: "Cerámico",
        technicalDescription: "Muro esmaltado 30 × 60 cm",
        unit: "m2",
        suppliedBy: "constructora",
        readiness: "rojo",
        totalShortageQuantity: 10,
        shortages: [block("REQ-CER", "MAT-CER", 10)],
        concurrentDemands: [],
        restrictions: [],
      },
      {
        requirementId: "REQ-PAINT",
        materialId: "MAT-PAINT",
        materialName: "Pintura",
        technicalDescription: null,
        unit: "litro",
        suppliedBy: "subcontratista",
        readiness: "por_verificar",
        totalShortageQuantity: 0,
        shortages: [],
        concurrentDemands: [],
        restrictions: [],
      },
    ],
    evidence: {
      workId: "OBRA-TEST",
      revision: 2,
      source: "test",
      sourceRecordId: "TEST-1",
      observedAt: "2026-12-20T08:00:00-03:00",
      receivedAt: "2026-12-20T08:00:00-03:00",
      reportedBy: "test",
      verificationStatus: "pendiente",
    },
  };

  const card = toWorkItemCard(evaluation, { name: "Revestimiento", unit: "m2" }, undefined, {
    purchaseOrderLines: [
      { orderId: "OC-1", orderStatus: "aprobada", supplierId: "PROV-1", ordered: 10, received: 0, allocations: [{ requirementId: "REQ-CER" }] },
      { orderId: "OC-2", orderStatus: "emitida", supplierId: "PROV-2", ordered: 5, received: 0, allocations: [{ requirementId: "REQ-CER" }] },
    ],
    supplierNames: new Map([["PROV-1", "Proveedor Uno"], ["PROV-2", "Proveedor Dos"]]),
    assignments: [
      { requirementId: "REQ-CER", crewId: "CREW-SUB", date: "2026-12-24", startTime: "08:00", plannedQuantity: 10 },
      { requirementId: "REQ-PAINT", crewId: "CREW-SUB", date: "2026-12-24", startTime: "08:00", plannedQuantity: 10 },
    ],
    requirements: [
      { requirementId: "REQ-CER", consumptionPerUnit: 1 },
      { requirementId: "REQ-PAINT", consumptionPerUnit: 2 },
    ],
    crews: [{ crewId: "CREW-SUB", organization: "Subcontrato Sintético", ownerActorId: "ACT-LUIS" }],
    actorNames: new Map([["ACT-LUIS", "Luis"]]),
    receiptNotices: [],
  });

  assert.equal(card.materials[0].required, 10);
  assert.equal(card.materials[0].shortage, 10);
  assert.deepEqual(card.materials[0].purchaseOrders.map((line) => line.supplierName), ["Proveedor Uno", "Proveedor Dos"]);
  assert.equal(card.materials[1].description, "Detalle pendiente");
  assert.equal(card.materials[1].required, 20);
  assert.equal(card.materials[1].shortage, null);
  assert.equal(card.materials[1].supplyOwner, "Luis · Subcontrato Sintético");
  assert.equal(card.materials[1].receiptNotice, "pending");
});
