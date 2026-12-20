import assert from "node:assert/strict";
import test from "node:test";
import type { ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import baseline from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import shortages from "../../db/src/contracts/mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import { respondToConformity } from "./conformity.ts";
import { searchAlternativePlans } from "./alternatives.ts";
import { proposeAlternative, reviewProposal } from "./proposal-review.ts";

const initial = shortages as ReadinessEvaluation;
const terrain = { actorId: "ACT-TERRENO", workId: initial.workId };
const subcontractor = { actorId: "ACT-SUB-TB", workId: initial.workId };
const confirm = {
  action: "confirmar_cuadrilla",
  eventId: "DEC-03",
  occurredAt: "2026-12-20T08:25:00-03:00",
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
    occurredAt: "2026-12-20T08:20:00-03:00",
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
    occurredAt: "2026-12-20T08:22:00-03:00",
    reason: "Apruebo el piso 6 sujeto a la confirmación del subcontratista.",
  });
  assert.ok(approved.ok, !approved.ok ? approved.reason : "");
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

test("una opción concreta conserva dos cuadrillas y espera ambas empresas antes de aplicar", () => {
  const { snapshot, evaluation, proposal } = afterCorrection();
  const candidata = snapshot.candidateActivities.find((item) => item.activityId === "ACT-PTAB-P6-EST")!;
  const segundaCuadrilla = snapshot.crews.find((crew) => crew.crewId === "EL")!;
  segundaCuadrilla.specialties.push("tabiques");
  segundaCuadrilla.ownerActorId = "ACT-SUB-EL";
  snapshot.actors.push({ actorId: "ACT-SUB-EL", role: "subcontractor", roleLabel: "Subcontratista eléctrico", personaName: "Diego", organization: "Eléctricos Obra Ltda." });
  snapshot.candidateActivities.push({ ...candidata, assignmentId: "CAND-P6-EL", crewId: "EL" });
  const options = searchAlternativePlans(snapshot, evaluation).options.filter((item) => item.eligible);
  const sameFrontPair = options.some((left, index) => options.slice(index + 1).some((right) =>
    left.moves.map((move) => move.frontId).join() === right.moves.map((move) => move.frontId).join() &&
    left.moves.map((move) => move.crewId).join() !== right.moves.map((move) => move.crewId).join() &&
    left.optionId !== right.optionId
  ));
  assert.ok(sameFrontPair, "la búsqueda conserva dos combinaciones distintas para el mismo frente");
  const option = options.find((item) =>
    item.eligible && item.moves.length === 2 && new Set(item.moves.map((move) => move.crewId)).size === 2
  );
  assert.ok(option);
  const concreta = {
    ...proposal,
    proposalId: "PROP-PTAB-DOS-EMPRESAS",
    optionId: option.optionId,
    moves: option.moves,
    affectedAssignments: option.moves.map((move) => move.assignmentId),
    recommendedFrontId: null,
  };
  const approved = reviewProposal(snapshot, evaluation, concreta, terrain, {
    action: "aprobar", eventId: "APR-DOS-EMPRESAS", occurredAt: "2026-12-20T08:22:00-03:00", reason: "Apruebo esta combinación exacta.",
  });
  assert.ok(approved.ok, !approved.ok ? approved.reason : "");
  assert.deepEqual(approved.conformityRequests?.map((request) => request.actorId).sort(), ["ACT-SUB-EL", "ACT-SUB-TB"]);
  const first = respondToConformity(approved.snapshot, evaluation, approved.proposal, approved.decision, subcontractor, confirm);
  assert.ok(first.ok && first.outcome === "confirmada_parcial");
  assert.equal(first.snapshot.planVersion, 1);
  const concurrent = structuredClone(first.snapshot);
  const usedMaterial = concreta.moves[0]!.materialId;
  const changedStock = concurrent.inventory.find((item) => item.materialId === usedMaterial);
  assert.ok(changedStock);
  changedStock.onHand = 0;
  const staleFinal = respondToConformity(concurrent, evaluation, first.proposal, approved.decision,
    { actorId: "ACT-SUB-EL", workId: initial.workId }, { ...confirm, eventId: "DEC-04-EL-STALE" }, [first.decision]);
  assert.equal(staleFinal.ok, false, "un cambio de stock concurrente invalida la opción antes de aplicar");
  assert.equal(concurrent.planVersion, 1);
  const second = respondToConformity(first.snapshot, evaluation, first.proposal, approved.decision,
    { actorId: "ACT-SUB-EL", workId: initial.workId }, { ...confirm, eventId: "DEC-04-EL" }, [first.decision]);
  assert.ok(second.ok && second.outcome === "aplicada");
  assert.equal(second.snapshot.planVersion, 2);
  assert.deepEqual(second.snapshot.plan.filter((block) => concreta.affectedAssignments.includes(block.assignmentId)).map((block) => block.crewId).sort(), ["EL", "TB"]);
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
