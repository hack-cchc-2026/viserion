import assert from "node:assert/strict";
import test from "node:test";
import type { ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import baseline from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import shortages from "../../db/src/contracts/mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import { proposeAlternative, reviewProposal } from "./proposal-review.ts";

const evaluation = shortages as ReadinessEvaluation;
const terrain = { actorId: "ACT-TERRENO", workId: evaluation.workId };
const correction = {
  action: "corregir",
  eventId: "DEC-01",
  occurredAt: "2026-12-20T08:20:00-03:00",
  frontId: "F-P4",
  reason: "El piso 4 no se puede, faltan los eléctricos.",
} as const;

function prepare() {
  const snapshot = structuredClone(baseline) as WorksiteSnapshot;
  snapshot.revision = evaluation.revision;
  snapshot.evidence.revision = evaluation.revision;
  const proposal = proposeAlternative(snapshot, evaluation, "PROP-PTAB-01");
  assert.ok(proposal);
  return { snapshot, proposal };
}

test("terreno bloquea el piso 4, invalida la propuesta y recibe la del piso 6", () => {
  const { snapshot, proposal } = prepare();
  assert.equal(proposal.recommendedFrontId, "F-P4");
  assert.match(proposal.reasons.join(" "), /180 perfil/);
  const original = structuredClone(snapshot);
  const result = reviewProposal(snapshot, evaluation, proposal, terrain, correction);
  assert.ok(result.ok);
  assert.equal(result.proposal.status, "invalidada");
  assert.equal(result.replacement?.recommendedFrontId, "F-P6");
  assert.notEqual(result.replacement?.proposalId, proposal.proposalId);
  assert.equal(result.replacement?.revision, 3);
  assert.deepEqual(result.replacement?.affectedAssignments, ["TB3", "TB4"]);
  assert.equal(result.decision.reason, correction.reason);
  assert.equal(result.decision.proposalId, proposal.proposalId);
  assert.equal(result.decision.resultingPlanVersion, 1);
  assert.equal(result.snapshot.planVersion, 1);
  assert.deepEqual(result.snapshot.plan, original.plan);
  assert.deepEqual(result.snapshot.inventory, original.inventory);
  assert.deepEqual(snapshot, original);
  const stale = reviewProposal(result.snapshot, evaluation, proposal, terrain, correction);
  assert.ok(!stale.ok);
  assert.equal(stale.status, 409);
});

test("si el piso 6 tampoco es viable, conserva la corrección y explica el bloqueo", () => {
  const { snapshot, proposal } = prepare();
  const floor6 = snapshot.fronts.find((front) => front.frontId === "F-P6")!;
  floor6.released = null;
  const result = reviewProposal(snapshot, evaluation, proposal, terrain, correction);
  assert.ok(result.ok);
  assert.equal(result.proposal.status, "invalidada");
  assert.equal(result.replacement, null);
  assert.match(result.reasons.join(" "), /Terreno debe confirmar la liberación/);
});

test("proveedor y actor de otra obra reciben 403 al intentar aprobar", () => {
  const { snapshot, proposal } = prepare();
  const provider = snapshot.actors.find((actor) => actor.role === "supplier")!;
  for (const actor of [
    { actorId: provider.actorId, workId: snapshot.workId },
    { ...terrain, workId: "OTRA-OBRA" },
  ]) {
    const result = reviewProposal(snapshot, evaluation, proposal, actor, {
      ...correction, action: "aprobar",
    });
    assert.ok(!result.ok);
    assert.equal(result.status, 403);
  }
  assert.equal(proposal.status, "propuesta");
});

test("el rechazo de terreno cierra con motivo y conserva el estado de la obra", () => {
  const { snapshot, proposal } = prepare();
  const result = reviewProposal(snapshot, evaluation, proposal, terrain, {
    ...correction, action: "rechazar", reason: "La cuadrilla seguirá su plan.",
  });
  assert.ok(result.ok);
  assert.equal(result.proposal.status, "rechazada");
  assert.equal(result.decision.reason, "La cuadrilla seguirá su plan.");
  assert.equal(result.replacement, null);
  assert.equal(result.snapshot, snapshot);
});

test("la aprobación vigente queda en espera; pausa, vencimiento y falta de stock la bloquean", () => {
  const { snapshot, proposal } = prepare();
  const command = { ...correction, action: "aprobar" } as const;
  const approved = reviewProposal(snapshot, evaluation, proposal, terrain, command);
  assert.ok(approved.ok);
  assert.equal(approved.proposal.status, "espera_conformidad");
  assert.equal(approved.snapshot, snapshot);

  const expired = { ...proposal, evidence: { ...proposal.evidence, validUntil: command.occurredAt } };
  assert.equal(reviewProposal(snapshot, evaluation, expired, terrain, command).ok, false);
  const profiles = snapshot.inventory.find((item) => item.unit === "perfil")!;
  profiles.onHand = 0;
  assert.equal(reviewProposal(snapshot, evaluation, proposal, terrain, command).ok, false);
  snapshot.control.agentPaused = true;
  assert.equal(reviewProposal(snapshot, evaluation, proposal, terrain, correction).ok, false);
});
