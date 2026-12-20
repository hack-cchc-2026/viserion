import assert from "node:assert/strict";
import test from "node:test";
import type { ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import baseline from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import shortages from "../../db/src/contracts/mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import { evaluateAlternatives } from "./alternatives.ts";

const evaluation = shortages as ReadinessEvaluation;

function worksite(): WorksiteSnapshot {
  const snapshot = structuredClone(baseline) as WorksiteSnapshot;
  // El cálculo del ejemplo corresponde a la revisión posterior al compromiso.
  snapshot.revision = evaluation.revision;
  snapshot.evidence.revision = evaluation.revision;
  return snapshot;
}

test("evalúa TB3 y TB4 y recomienda el piso 4 por su menor consumo de perfiles", () => {
  const snapshot = worksite();
  const original = structuredClone(snapshot);
  const result = evaluateAlternatives(snapshot, evaluation);
  assert.deepEqual(result.affectedAssignments, ["TB3", "TB4"]);
  assert.deepEqual(result.alternatives.map((item) => [
    item.frontId, item.eligible, item.requiredMaterialTotal, item.availableStock,
  ]), [["F-P4", true, 180, 380], ["F-P6", true, 200, 380]]);
  assert.equal(result.recommendedFrontId, "F-P4");
  assert.deepEqual(snapshot, original);
});

test("descarta un frente bloqueado y ofrece el piso 6; avisa si ninguno sirve", () => {
  const snapshot = worksite();
  const floor4 = snapshot.fronts.find((front) => front.frontId === "F-P4")!;
  const floor6 = snapshot.fronts.find((front) => front.frontId === "F-P6")!;
  floor4.released = false;
  assert.equal(evaluateAlternatives(snapshot, evaluation).recommendedFrontId, "F-P6");
  floor6.released = null;
  const result = evaluateAlternatives(snapshot, evaluation);
  assert.equal(result.recommendedFrontId, null);
  assert.match(result.alternatives[1].reasons.join(" "), /Terreno debe confirmar/);
});

test("descuenta reservas y evalúa el consumo de ambos bloques sin sustituir materiales", () => {
  const snapshot = worksite();
  const profiles = snapshot.inventory.find((item) => item.unit === "perfil")!;
  profiles.reserved = [{ assignmentId: "OTRO", quantity: 230 }];
  const result = evaluateAlternatives(snapshot, evaluation);
  assert.equal(result.recommendedFrontId, null);
  assert.ok(result.alternatives.every((item) => item.availableStock === 150 && !item.checks.freeMaterial));
  profiles.onHand = null;
  assert.ok(evaluateAlternatives(snapshot, evaluation).alternatives.every((item) =>
    item.availableStock === null && !item.eligible
  ));
});

test("descarta predecesoras pendientes y cruces de horario de la cuadrilla", () => {
  const snapshot = worksite();
  snapshot.candidateActivities[0].predecessors = ["ELECTRICIDAD"];
  assert.equal(evaluateAlternatives(snapshot, evaluation).recommendedFrontId, "F-P6");
  const block = snapshot.plan.find((item) => item.assignmentId === "TB4")!;
  snapshot.plan.push({ ...block, assignmentId: "OTRO" });
  const result = evaluateAlternatives(snapshot, evaluation);
  assert.equal(result.recommendedFrontId, null);
  assert.ok(result.alternatives.every((item) => !item.checks.crewAvailable));
});

test("bloquea una evaluación desfasada o un agente en pausa", () => {
  const snapshot = worksite();
  assert.equal(evaluateAlternatives(snapshot, { ...evaluation, revision: 1 }).alternatives.length, 0);
  snapshot.control.agentPaused = true;
  assert.equal(evaluateAlternatives(snapshot, evaluation).alternatives.length, 0);
});

test("espera el reparto de terreno ante demanda simultánea sin proponer frente", () => {
  const result = evaluateAlternatives(worksite(), {
    ...evaluation,
    concurrentDemands: [{
      requirementId: "REQ-PTAB-PLANCHAS", materialId: "MAT-PLANCHA-YC", unit: "plancha",
      date: "2026-12-28", startTime: "08:00", assignmentIds: ["TB3", "TB4"],
      requiredQuantity: 50, availableQuantity: 30, shortageQuantity: 20,
      allocationStatus: "pendiente_terreno",
    }],
  });
  assert.equal(result.recommendedFrontId, null);
  assert.deepEqual(result.affectedAssignments, []);
  assert.match(result.reasons.join(" "), /Terreno debe repartir/);
});
