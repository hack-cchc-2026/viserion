import assert from "node:assert/strict";
import test from "node:test";
import type { ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import baseline from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import shortages from "../../db/src/contracts/mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import { respondToConformity } from "./conformity.ts";
import { proposeAlternative, reviewProposal } from "./proposal-review.ts";

const initial = shortages as ReadinessEvaluation;
const terrain = { actorId: "ACT-TERRENO", workId: initial.workId };
const subcontractor = { actorId: "ACT-SUB-TB", workId: initial.workId };
const confirm = {
  action: "confirmar_cuadrilla",
  eventId: "DEC-03",
  occurredAt: "2026-12-14T08:25:00-03:00",
  reason: "Confirmo disponibilidad de la cuadrilla TB.",
} as const;

function afterCorrection() {
  const snapshot = structuredClone(baseline) as WorksiteSnapshot;
  snapshot.revision = initial.revision;
  const proposal = proposeAlternative(snapshot, initial, "PROP-PTAB-01");
  assert.ok(proposal);
  const corrected = reviewProposal(snapshot, initial, proposal, terrain, {
    action: "corregir",
    frontId: "F-P4",
    eventId: "DEC-01",
    occurredAt: "2026-12-14T08:20:00-03:00",
    reason: "Los eléctricos siguen en el piso 4.",
  });
  assert.ok(corrected.ok && corrected.replacement);
  // Se mantiene el faltante de ejemplo al actualizar la revisión por bloqueo del frente.
  const evaluation = { ...initial, revision: corrected.snapshot.revision };
  return { snapshot: corrected.snapshot, proposal: corrected.replacement, evaluation };
}

function afterApproval() {
  const { snapshot, proposal, evaluation } = afterCorrection();
  const approved = reviewProposal(snapshot, evaluation, proposal, terrain, {
    action: "aprobar",
    eventId: "DEC-02",
    occurredAt: "2026-12-14T08:22:00-03:00",
    reason: "Apruebo el piso 6 sujeto a la confirmación del subcontratista.",
  });
  assert.ok(approved.ok);
  assert.equal(approved.snapshot, snapshot);
  assert.equal(approved.snapshot.planVersion, 1);
  assert.equal(approved.decision.resultingPlanVersion, 1);
  assert.deepEqual(approved.conformityRequest, {
    ...subcontractor, proposalId: approved.proposal.proposalId, revision: snapshot.revision,
  });
  return { snapshot, proposal: approved.proposal, approval: approved.decision, evaluation };
}

test("solo la segunda conformidad mueve TB3 y TB4 al piso 6 y genera la versión 2", () => {
  const { snapshot, evaluation, proposal, approval } = afterApproval();
  const version1 = structuredClone(snapshot);
  const result = respondToConformity(snapshot, evaluation, proposal, approval, subcontractor, confirm);
  assert.ok(result.ok && result.outcome === "aplicada");
  assert.equal(result.proposal.status, "aplicada");
  assert.equal(result.decision.resultingPlanVersion, 2);
  assert.equal(result.snapshot.planVersion, 2);
  const [tb1, tb2, tb3, tb4] = result.snapshot.plan;
  assert.deepEqual([tb1, tb2], version1.plan.slice(0, 2));
  for (const [block, previous] of [[tb3, version1.plan[2]], [tb4, version1.plan[3]]]) {
    assert.equal(block.frontId, "F-P6");
    assert.equal(block.activityId, "ACT-PTAB-P6-EST");
    assert.equal(block.plannedQuantity, 100);
    for (const key of ["assignmentId", "aliasId", "crewId", "date", "startTime", "endTime"] as const) {
      assert.equal(block[key], previous[key]);
    }
  }
  const profiles = result.snapshot.inventory.find((item) => item.unit === "perfil")!;
  assert.equal(profiles.onHand, 380);
  assert.deepEqual(profiles.reserved, [
    { assignmentId: "TB3", quantity: 100 },
    { assignmentId: "TB4", quantity: 100 },
  ]);
  assert.deepEqual(snapshot, version1);

  const repeated = respondToConformity(
    result.snapshot, evaluation, result.proposal, approval, subcontractor, { ...confirm, eventId: "RE-03" },
  );
  assert.deepEqual(repeated, { ok: true, outcome: "ya_aplicada" });
});

test("el estado de espera por sí solo no reemplaza la aprobación de terreno", () => {
  const { snapshot, proposal, evaluation } = afterCorrection();
  const result = respondToConformity(
    snapshot, evaluation, { ...proposal, status: "espera_conformidad" }, null, subcontractor, confirm,
  );
  assert.ok(!result.ok);
  assert.equal(result.status, 409);
  assert.equal(snapshot.planVersion, 1);
});

test("la negativa conserva la versión 1, no reserva y devuelve un aviso para terreno", () => {
  const { snapshot, evaluation, proposal, approval } = afterApproval();
  const result = respondToConformity(snapshot, evaluation, proposal, approval, subcontractor, {
    ...confirm, action: "declinar_cuadrilla", reason: "La cuadrilla no está disponible.",
  });
  assert.ok(result.ok && result.outcome === "declinada");
  assert.equal(result.snapshot, snapshot);
  assert.equal(result.noticeTo, terrain.actorId);
  assert.equal(result.decision.resultingPlanVersion, 1);
  assert.equal(result.proposal.status, "rechazada");
  assert.ok(snapshot.inventory.every((item) => item.reserved.length === 0));
});

test("bloquea al actor incorrecto, el desfase y los cambios de stock o liberación", () => {
  const { snapshot, evaluation, proposal, approval } = afterApproval();
  const wrongActor = respondToConformity(snapshot, evaluation, proposal, approval, terrain, confirm);
  assert.ok(!wrongActor.ok);
  assert.equal(wrongActor.status, 403);
  assert.equal(respondToConformity({ ...snapshot, revision: 4 }, evaluation, proposal, approval, subcontractor, confirm).ok, false);
  const floor6 = snapshot.fronts.find((front) => front.frontId === "F-P6")!;
  floor6.released = false;
  assert.equal(respondToConformity(snapshot, evaluation, proposal, approval, subcontractor, confirm).ok, false);
  floor6.released = true;
  const profiles = snapshot.inventory.find((item) => item.unit === "perfil")!;
  profiles.onHand = 199;
  assert.equal(respondToConformity(snapshot, evaluation, proposal, approval, subcontractor, confirm).ok, false);
  assert.equal(snapshot.planVersion, 1);
});

test("bloquea en pausa y cuando vence la propuesta antes de confirmar", () => {
  const { snapshot, evaluation, proposal, approval } = afterApproval();
  const expired = { ...proposal, evidence: { ...proposal.evidence, validUntil: confirm.occurredAt } };
  assert.equal(respondToConformity(snapshot, evaluation, expired, approval, subcontractor, confirm).ok, false);
  snapshot.control.agentPaused = true;
  assert.equal(respondToConformity(snapshot, evaluation, proposal, approval, subcontractor, confirm).ok, false);
  assert.equal(snapshot.planVersion, 1);
});
