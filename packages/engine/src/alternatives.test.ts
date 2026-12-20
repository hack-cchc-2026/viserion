import assert from "node:assert/strict";
import test from "node:test";
import type { ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import baseline from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import shortages from "../../db/src/contracts/mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import { compareAlternativePlans, evaluateAlternatives, searchAlternativePlans } from "./alternatives.ts";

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

test("búsqueda acotada conserva planes parciales y elige piso 6 cuando piso 4 se bloquea", () => {
  const snapshot = worksite();
  snapshot.fronts.find((front) => front.frontId === "F-P4")!.released = false;
  const result = searchAlternativePlans(snapshot, evaluation);
  assert.equal(result.truncated, false);
  assert.ok(result.options.some((option) => option.eligible && option.moves.length === 1), "permite recuperar solo un bloque");
  const completas = result.options.filter((option) => option.eligible && option.moves.length === 2);
  assert.ok(completas.length > 0);
  assert.ok(completas.every((option) => option.moves.every((move) => move.frontId === "F-P6")));
});

test("permite segunda cuadrilla especializada, pero descarta traslapes, predecesoras y reservas ajenas", () => {
  const snapshot = worksite();
  const originalCrew = snapshot.crews.find((crew) => crew.crewId === "TB")!;
  snapshot.crews.push({ ...originalCrew, crewId: "TB-SEGUNDA", ownerActorId: "ACT-SUB-OTRA", available: true });
  snapshot.candidateActivities = snapshot.candidateActivities.map((candidate) => ({ ...candidate, crewId: "TB-SEGUNDA" }));
  const secondCrew = searchAlternativePlans(snapshot, evaluation);
  assert.ok(secondCrew.options.some((option) => option.eligible && option.moves.every((move) => move.crewId === "TB-SEGUNDA")));

  const comparison = compareAlternativePlans(snapshot, evaluation, secondCrew);
  const metricsFor = (blocks: number) => {
    const option = secondCrew.options.find((item) => item.eligible && item.moves.length === blocks);
    assert.ok(option);
    return comparison.options.find((item) => item.optionId === option.optionId)!.metrics;
  };
  const partial = metricsFor(1);
  const full = metricsFor(2);
  assert.deepEqual([comparison.baseline.idleLaborHours, partial.idleLaborHours.option, full.idleLaborHours.option], [32, 16, 0]);
  assert.deepEqual([comparison.baseline.delayDays, partial.delayDays.option, full.delayDays.option], [null, null, null]);
  assert.deepEqual([partial, full].map(({ materialDemand }) => materialDemand.find(({ unit }) => unit === "perfil")?.availableStock), [380, 380]);
  assert.deepEqual([partial, full].map(({ materialDemand }) => materialDemand.find(({ unit }) => unit === "perfil")?.option), [90, 180]);

  const bloqueado = worksite();
  bloqueado.plan.push({ ...bloqueado.plan.find((item) => item.assignmentId === "TB1")!, assignmentId: "BLOQUE-OTRO", date: "2026-12-28", startTime: "08:00", endTime: "12:00" });
  bloqueado.candidateActivities[0]!.predecessors = ["ELECTRICIDAD"];
  const perfiles = bloqueado.inventory.find((item) => item.unit === "perfil")!;
  perfiles.onHand = 100;
  perfiles.reserved = [{ assignmentId: "TB1", quantity: 50 }];
  const result = searchAlternativePlans(bloqueado, evaluation);
  assert.ok(result.options.every((option) => !option.eligible));
  assert.ok(result.options.some((option) => option.reasons.some((reason) => /traslapa/.test(reason))));
  assert.ok(result.options.some((option) => option.reasons.some((reason) => /predecesoras/.test(reason))));
  assert.ok(result.options.some((option) => option.reasons.some((reason) => /Stock libre insuficiente/.test(reason))));
});

test("limita combinaciones y declara la búsqueda truncada", () => {
  const result = searchAlternativePlans(worksite(), evaluation, { maxCombinations: 1 });
  assert.equal(result.evaluatedCombinations, 1);
  assert.equal(result.truncated, true);
});

test("compara trabajo, horas ociosas, atraso desconocido y stock por unidad; identifica una opción superior", () => {
  const snapshot = worksite();
  const search = searchAlternativePlans(snapshot, evaluation);
  const comparison = compareAlternativePlans(snapshot, evaluation, { ...search, options: search.options.filter((option) => option.moves.length === 2) });
  const best = comparison.options.find((option) => option.optionId === comparison.bestOptionId);
  assert.ok(best, JSON.stringify({ options: comparison.options, requiresTerrainPriority: comparison.requiresTerrainPriority }));
  assert.equal(comparison.requiresTerrainPriority, false);
  assert.deepEqual(best.metrics.recoveredWork, { quantity: 55, unit: "plancha" });
  assert.equal(best.metrics.idleLaborHours.baseline, 32);
  assert.equal(best.metrics.idleLaborHours.option, 0);
  assert.equal(best.metrics.delayDays.baseline, null);
  assert.match(best.metrics.delayDays.reason, /fecha objetivo/);
  assert.deepEqual(best.metrics.materialDemand.map((item) => [item.materialId, item.unit, item.option]), [["MAT-PLANCHA-YC", "plancha", 0], ["MAT-PERFIL-MET", "perfil", 180]]);
});

test("pide prioridad cuando las opciones viables usan materiales diferentes y declara datos incompletos", () => {
  const snapshot = worksite();
  const profiles = snapshot.requirements.find((item) => item.requirementId === "REQ-PTAB-PERFILES")!;
  const other = { ...profiles, requirementId: "REQ-PTAB-OTRO", materialId: "MAT-CEMENTO", materialName: "Cemento", unit: "saco" };
  snapshot.requirements.push(other);
  snapshot.inventory.push({ workId: snapshot.workId, materialId: other.materialId, unit: other.unit, onHand: 300, withdrawn: 0, reserved: [] });
  snapshot.candidateActivities[1] = { ...snapshot.candidateActivities[1]!, requirementId: other.requirementId, plannedQuantity: 90 };
  const search = searchAlternativePlans(snapshot, evaluation);
  const comparison = compareAlternativePlans(snapshot, evaluation, search);
  assert.equal(comparison.bestOptionId, null);
  assert.equal(comparison.requiresTerrainPriority, true);
  assert.ok(comparison.options.some((option) => option.metrics.materialDemand.some((item) => item.unit === "perfil")));
  assert.ok(comparison.options.some((option) => option.metrics.materialDemand.some((item) => item.unit === "saco")));

  snapshot.crews.find((crew) => crew.crewId === "TB")!.headcount = 0;
  const incompleta = searchAlternativePlans(snapshot, evaluation);
  assert.equal(incompleta.options.some((option) => option.eligible), false);
  const conBusquedaInterrumpida = compareAlternativePlans(snapshot, evaluation, { ...incompleta, truncated: true });
  assert.ok(conBusquedaInterrumpida.reasons.some((reason) => /truncada/.test(reason)));
});
