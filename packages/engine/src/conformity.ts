import type {
  AlternativeProposal,
  DecisionRecord,
  ReadinessEvaluation,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";
import { findAffectedCrew, findAffectedCrews, findCurrentAlternativeOption, revalidateProposedFront } from "./alternatives.ts";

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
      outcome: "aplicada" | "declinada" | "confirmada_parcial";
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
  priorConformities: DecisionRecord[] = [],
): ConformityResult {
  const crews = findAffectedCrews(snapshot, proposal);
  const crew = crews.find((item) => item.ownerActorId === actor.actorId);
  const subcontractor = snapshot.actors.find((entry) =>
    entry.actorId === actor.actorId && entry.role === "subcontractor"
  );
  if (!subcontractor || !crew ||
      actor.workId !== snapshot.workId || proposal.workId !== snapshot.workId) {
    return { ok: false, status: 403, reason: "Solo el subcontratista de esta cuadrilla puede responder." };
  }
  if (command.action !== "confirmar_cuadrilla" && command.action !== "declinar_cuadrilla") {
    return { ok: false, status: 422, reason: "La respuesta debe confirmar o declinar la disponibilidad." };
  }
  if (snapshot.control.agentPaused) {
    return { ok: false, status: 409, reason: "El agente está en pausa." };
  }
  if (proposal.status === "aplicada" && command.action === "confirmar_cuadrilla") {
    return { ok: true, outcome: "ya_aplicada" };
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
  if (proposal.optionId && !findCurrentAlternativeOption(snapshot, evaluation, proposal)) {
    return { ok: false, status: 409, reason: "La combinación aprobada cambió o dejó de ser factible. Se requiere una nueva opción." };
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

  const confirmados = new Set([
    ...priorConformities.filter((decision) => decision.proposalId === proposal.proposalId && decision.action === "confirmar_cuadrilla").map((decision) => decision.actorId),
    actor.actorId,
  ]);
  const requiredOwners = [...new Set(crews.map((item) => item.ownerActorId).filter((owner): owner is string => Boolean(owner)))];
  if (requiredOwners.length === 0 || requiredOwners.some((owner) => !confirmados.has(owner))) {
    return { ok: true, outcome: "confirmada_parcial", snapshot, proposal, decision };
  }

  if (proposal.optionId && proposal.moves?.length) {
    const affected = new Set(proposal.affectedAssignments);
    const moves = new Map(proposal.moves.map((move) => [move.assignmentId, move]));
    const plan = snapshot.plan.map((block) => {
      const move = moves.get(block.assignmentId);
      if (!move || !affected.has(block.assignmentId)) return block;
      const candidate = snapshot.candidateActivities.find((item) => item.workId === snapshot.workId &&
        item.workItemId === proposal.workItemId && item.activityId === move.activityId && item.frontId === move.frontId &&
        item.crewId === move.crewId && item.requirementId === move.requirementId && item.plannedQuantity === move.plannedQuantity &&
        item.available && item.released && item.skilled && item.predecessors.length === 0 && item.restrictions.length === 0);
      if (!candidate) return block;
      return { ...candidate, assignmentId: block.assignmentId, aliasId: block.aliasId, date: block.date, startTime: block.startTime, endTime: block.endTime };
    });
    if (proposal.affectedAssignments.some((id) => !moves.has(id) || !plan.some((block) => block.assignmentId === id && block.workItemId === proposal.workItemId && block.crewId === moves.get(id)?.crewId))) {
      return { ok: false, status: 409, reason: "Una asignación de la opción ya no se puede aplicar. Vuelve a buscar." };
    }
    const inventory = snapshot.inventory.map((stock) => {
      if (stock.workId !== snapshot.workId) return stock;
      const reserved = stock.reserved.filter((item) => !affected.has(item.assignmentId));
      for (const move of proposal.moves ?? []) {
        const requirement = snapshot.requirements.find((item) => item.workId === snapshot.workId && item.requirementId === move.requirementId && item.workItemId === proposal.workItemId);
        if (requirement?.materialId === stock.materialId && requirement.unit === stock.unit) {
          reserved.push({ assignmentId: move.assignmentId, quantity: move.plannedQuantity * requirement.consumptionPerUnit });
        }
      }
      return { ...stock, reserved };
    });
    const revision = snapshot.revision + 1;
    const planVersion = snapshot.planVersion + 1;
    return {
      ok: true,
      outcome: "aplicada",
      proposal: { ...proposal, status: "aplicada" },
      decision: { ...decision, resultingPlanVersion: planVersion },
      snapshot: { ...snapshot, plan, inventory, revision, planVersion, evidence: { ...decision.evidence, revision } },
    };
  }

  const legacyCrew = findAffectedCrew(snapshot, proposal);
  const target = evaluation.workItemId === proposal.workItemId &&
    revalidateProposedFront(snapshot, evaluation, proposal);
  const activity = target && snapshot.candidateActivities.find((item) =>
    item.workId === snapshot.workId && item.workItemId === proposal.workItemId &&
    item.activityId === target.activityId && item.frontId === target.frontId &&
    item.requirementId === target.requirementId && item.crewId === legacyCrew?.crewId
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
