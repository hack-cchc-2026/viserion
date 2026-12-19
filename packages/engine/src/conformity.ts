import type {
  AlternativeProposal,
  DecisionRecord,
  ReadinessEvaluation,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";
import { findAffectedCrew, revalidateProposedFront } from "./alternatives.ts";

type ConformityCommand = {
  action: "confirmar_cuadrilla" | "declinar_cuadrilla";
  eventId: string;
  occurredAt: string;
  reason: string;
};

type ConformityResult =
  | { ok: false; status: 403 | 409 | 422; reason: string }
  | { ok: true; outcome: "ya_aplicada" }
  | {
      ok: true;
      outcome: "aplicada" | "declinada";
      snapshot: WorksiteSnapshot;
      proposal: AlternativeProposal;
      decision: DecisionRecord;
      noticeTo?: string;
    };

/** Calcula el cambio para aplicar junto al registro y las reservas en una sola transacción. */
export function respondToConformity(
  snapshot: WorksiteSnapshot,
  evaluation: ReadinessEvaluation,
  proposal: AlternativeProposal,
  approval: DecisionRecord | null,
  actor: { actorId: string; workId: string },
  command: ConformityCommand,
): ConformityResult {
  const crew = findAffectedCrew(snapshot, proposal);
  const subcontractor = snapshot.actors.find((entry) =>
    entry.actorId === actor.actorId && entry.role === "subcontractor"
  );
  if (!subcontractor || !crew || crew.ownerActorId !== actor.actorId ||
      actor.workId !== snapshot.workId || proposal.workId !== snapshot.workId) {
    return { ok: false, status: 403, reason: "Solo el subcontratista de esta cuadrilla puede responder." };
  }
  if (command.action !== "confirmar_cuadrilla" && command.action !== "declinar_cuadrilla") {
    return { ok: false, status: 422, reason: "La respuesta debe confirmar o declinar la disponibilidad." };
  }
  // OBS-OSCAR-3: revisar la pausa antes de «ya_aplicada» para registrar el bloqueo. Ver src/aceptacion-s4.test.ts.
  if (proposal.status === "aplicada" && command.action === "confirmar_cuadrilla") {
    return { ok: true, outcome: "ya_aplicada" };
  }
  if (snapshot.control.agentPaused) {
    return { ok: false, status: 409, reason: "El agente está en pausa." };
  }
  const reason = command.reason.trim();
  const timestamp = Date.parse(command.occurredAt);
  if (!reason || !command.eventId.trim() || !Number.isFinite(timestamp)) {
    return { ok: false, status: 422, reason: "La respuesta requiere motivo, identificador y fecha válidos." };
  }
  const manager = snapshot.actors.find((entry) =>
    entry.actorId === approval?.actorId && entry.role === "site_manager"
  );
  if (!approval || !manager || proposal.status !== "espera_conformidad" ||
      approval.action !== "aprobar" || approval.role !== manager.role ||
      approval.workId !== snapshot.workId || approval.workItemId !== proposal.workItemId ||
      approval.proposalId !== proposal.proposalId || approval.revision !== proposal.revision ||
      approval.resultingPlanVersion !== snapshot.planVersion || !(Date.parse(approval.occurredAt) <= timestamp) ||
      proposal.revision !== snapshot.revision ||
      (proposal.evidence.validUntil && !(Date.parse(proposal.evidence.validUntil) > timestamp))) {
    return { ok: false, status: 409, reason: "Se requiere una aprobación vigente de terreno para esta propuesta." };
  }

  const decision: DecisionRecord = {
    contractVersion: snapshot.contractVersion,
    eventId: command.eventId,
    workId: snapshot.workId,
    workItemId: proposal.workItemId,
    proposalId: proposal.proposalId,
    revision: proposal.revision,
    actorId: subcontractor.actorId,
    role: subcontractor.role,
    action: command.action,
    reason,
    occurredAt: command.occurredAt,
    resultingPlanVersion: snapshot.planVersion,
    evidence: {
      workId: snapshot.workId,
      revision: proposal.revision,
      source: "conformidad_subcontratista",
      sourceRecordId: command.eventId,
      observedAt: command.occurredAt,
      receivedAt: command.occurredAt,
      reportedBy: subcontractor.actorId,
      verificationStatus: "verificado",
    },
  };
  if (command.action === "declinar_cuadrilla") {
    return {
      ok: true, outcome: "declinada", snapshot, decision, noticeTo: manager.actorId,
      proposal: { ...proposal, status: "rechazada" },
    };
  }

  const target = evaluation.workItemId === proposal.workItemId &&
    revalidateProposedFront(snapshot, evaluation, proposal);
  const activity = target && snapshot.candidateActivities.find((item) =>
    item.workId === snapshot.workId && item.workItemId === proposal.workItemId &&
    item.activityId === target.activityId && item.frontId === target.frontId &&
    item.requirementId === target.requirementId && item.crewId === crew.crewId
  );
  const requirement = target && snapshot.requirements.find((item) =>
    item.workId === snapshot.workId && item.workItemId === proposal.workItemId &&
    item.requirementId === target.requirementId && item.materialId === target.materialId
  );
  if (!target || !activity || !requirement) {
    return { ok: false, status: 409, reason: "El frente o el faltante cambió. Recalcula y solicita una nueva aprobación." };
  }
  const affected = new Set(proposal.affectedAssignments);
  const plan = snapshot.plan.map((block) => block.workId === snapshot.workId &&
    block.workItemId === proposal.workItemId && affected.has(block.assignmentId)
    ? {
        ...activity,
        assignmentId: block.assignmentId,
        aliasId: block.aliasId,
        date: block.date,
        startTime: block.startTime,
        endTime: block.endTime,
      }
    : block
  );
  const reservations = proposal.affectedAssignments.map((assignmentId) => ({
    assignmentId,
    quantity: activity.plannedQuantity * requirement.consumptionPerUnit,
  }));
  const inventory = snapshot.inventory.map((stock) => {
    if (stock.workId !== snapshot.workId) return stock;
    const reserved = stock.reserved.filter((item) => !affected.has(item.assignmentId));
    if (stock.materialId === target.materialId && stock.unit === requirement.unit) {
      reserved.push(...reservations);
    }
    return { ...stock, reserved };
  });
  // OBS-OSCAR-1: dos llamadas con la misma propuesta en espera producen dos «aplicada»; el servidor debe
  // actualizar la propuesta solo si sigue en espera_conformidad. Ver src/aceptacion-s4.test.ts.
  const revision = snapshot.revision + 1;
  const planVersion = snapshot.planVersion + 1;
  return {
    ok: true,
    outcome: "aplicada",
    proposal: { ...proposal, status: "aplicada" },
    decision: { ...decision, resultingPlanVersion: planVersion },
    snapshot: {
      ...snapshot, plan, inventory, revision, planVersion,
      evidence: { ...decision.evidence, revision },
    },
  };
}
