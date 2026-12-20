import type {
  AlternativeProposal,
  DecisionRecord,
  ReadinessEvaluation,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";
import { evaluateAlternatives, findAffectedCrews, findCurrentAlternativeOption, revalidateProposedFront } from "./alternatives.ts";

type ReviewCommand = {
  eventId: string;
  occurredAt: string;
  reason: string;
} & ({ action: "corregir"; frontId: string } | { action: "rechazar" } | { action: "aprobar"; frontId?: string });

type ReviewResult =
  | { ok: false; status: 403 | 409 | 422; reason: string }
  | {
      ok: true;
      snapshot: WorksiteSnapshot;
      proposal: AlternativeProposal;
      decision: DecisionRecord;
      replacement: AlternativeProposal | null;
      reasons: string[];
      conformityRequest?: { actorId: string; workId: string; proposalId: string; revision: number };
      conformityRequests?: Array<{ actorId: string; workId: string; proposalId: string; revision: number }>;
    };

export function proposeAlternative(
  snapshot: WorksiteSnapshot,
  evaluation: ReadinessEvaluation,
  proposalId: string,
): AlternativeProposal | null {
  const result = evaluateAlternatives(snapshot, evaluation);
  if (!result.alternatives.some((alternative) => alternative.eligible)) return null;
  return {
    ...result,
    contractVersion: snapshot.contractVersion,
    proposalId,
    workId: snapshot.workId,
    workItemId: evaluation.workItemId,
    revision: snapshot.revision,
    status: "propuesta",
    evidence: evaluation.evidence,
    reasons: [
      ...result.reasons,
      ...result.alternatives.filter((item) => item.eligible && item.frontId === result.recommendedFrontId)
        .flatMap((item) => item.reasons),
    ],
  };
}

/** Devuelve el cambio de dominio para que el servidor lo aplique en una transacción. */
export function reviewProposal(
  snapshot: WorksiteSnapshot,
  evaluation: ReadinessEvaluation,
  proposal: AlternativeProposal,
  actor: { actorId: string; workId: string },
  command: ReviewCommand,
): ReviewResult {
  const manager = snapshot.actors.find((entry) =>
    entry.actorId === actor.actorId && entry.role === "site_manager"
  );
  if (!manager || actor.workId !== snapshot.workId) {
    return { ok: false, status: 403, reason: "Solo terreno de esta obra puede revisar la propuesta." };
  }
  if (snapshot.control.agentPaused) {
    return { ok: false, status: 409, reason: "El agente está en pausa." };
  }
  const timestamp = Date.parse(command.occurredAt);
  const reason = command.reason.trim();
  if (!reason || !command.eventId.trim() || !Number.isFinite(timestamp)) {
    return { ok: false, status: 422, reason: "La decisión requiere motivo, identificador y fecha válidos." };
  }
  if (proposal.status !== "propuesta" || proposal.workId !== snapshot.workId ||
      proposal.revision !== snapshot.revision || evaluation.workId !== snapshot.workId ||
      evaluation.revision !== snapshot.revision || proposal.workItemId !== evaluation.workItemId ||
      (proposal.evidence.validUntil && !(Date.parse(proposal.evidence.validUntil) > timestamp))) {
    return { ok: false, status: 409, reason: "La propuesta perdió vigencia. Revisa el faltante actualizado." };
  }

  const decision: DecisionRecord = {
    contractVersion: snapshot.contractVersion,
    eventId: command.eventId,
    workId: snapshot.workId,
    workItemId: proposal.workItemId,
    proposalId: proposal.proposalId,
    revision: proposal.revision,
    actorId: manager.actorId,
    role: manager.role,
    action: command.action,
    reason,
    occurredAt: command.occurredAt,
    resultingPlanVersion: snapshot.planVersion,
    evidence: {
      workId: snapshot.workId,
      revision: proposal.revision,
      source: "decision_terreno",
      sourceRecordId: command.eventId,
      observedAt: command.occurredAt,
      receivedAt: command.occurredAt,
      reportedBy: manager.actorId,
      verificationStatus: "verificado",
    },
  };

  if (command.action === "rechazar") {
    return {
      ok: true, snapshot, decision, replacement: null, reasons: [reason],
      proposal: { ...proposal, status: "rechazada" },
    };
  }
  if (command.action === "aprobar") {
    const frontId = command.frontId ?? proposal.recommendedFrontId;
    if (proposal.optionId && !findCurrentAlternativeOption(snapshot, evaluation, proposal)) {
      return { ok: false, status: 409, reason: "La opción concreta cambió o dejó de ser factible; hay que buscar otra." };
    }
    if (!proposal.optionId && (!frontId || !proposal.alternatives.some((item) => item.eligible && item.frontId === frontId))) {
      return { ok: false, status: 422, reason: "Terreno debe elegir un frente viable de la propuesta." };
    }
    const selected = { ...proposal, recommendedFrontId: proposal.optionId ? proposal.recommendedFrontId : frontId };
    if (!proposal.optionId && !revalidateProposedFront(snapshot, evaluation, selected)) {
      return { ok: false, status: 409, reason: "El frente o el faltante cambió. Se requiere una nueva propuesta." };
    }
    const crews = findAffectedCrews(snapshot, proposal);
    const subcontractors = [...new Map(crews.flatMap((crew) => {
      const owner = snapshot.actors.find((entry) => entry.actorId === crew.ownerActorId && entry.role === "subcontractor");
      return owner ? [[owner.actorId, owner] as const] : [];
    })).values()];
    if (crews.length === 0 || subcontractors.length === 0 || crews.some((crew) => !subcontractors.some((owner) => owner.actorId === crew.ownerActorId))) {
      return { ok: false, status: 409, reason: "Falta identificar al subcontratista de la cuadrilla." };
    }
    return {
      ok: true, snapshot, decision, replacement: null, reasons: [reason],
      proposal: { ...selected, status: "espera_conformidad" },
      conformityRequest: {
        actorId: subcontractors[0]!.actorId,
        workId: snapshot.workId,
        proposalId: proposal.proposalId,
        revision: proposal.revision,
      },
      conformityRequests: subcontractors.map((subcontractor) => ({
        actorId: subcontractor.actorId,
        workId: snapshot.workId,
        proposalId: proposal.proposalId,
        revision: proposal.revision,
      })),
    };
  }

  if (!proposal.alternatives.some((item) => item.eligible && item.frontId === command.frontId)) {
    return { ok: false, status: 422, reason: "Indica un frente viable de la propuesta para corregirlo." };
  }
  const corrected = {
    ...snapshot,
    fronts: snapshot.fronts.map((front) =>
      front.workId === snapshot.workId && front.frontId === command.frontId
        ? { ...front, released: false, releaseNote: reason }
        : front
    ),
  };
  const recalculated = evaluateAlternatives(corrected, evaluation);
  const revision = snapshot.revision + 1;
  const evidence = { ...decision.evidence, revision };
  const reasons = [
    reason,
    ...recalculated.reasons,
    ...recalculated.alternatives.flatMap((item) =>
      item.frontId === recalculated.recommendedFrontId || !recalculated.recommendedFrontId ? item.reasons : []
    ),
  ];
  const replacement = recalculated.alternatives.some((item) => item.eligible)
    ? {
        ...proposal,
        ...recalculated,
        proposalId: `${proposal.proposalId}:${command.eventId}`,
        revision,
        evidence,
        reasons,
      }
    : null;
  return {
    ok: true,
    snapshot: { ...corrected, revision, evidence },
    proposal: { ...proposal, status: "invalidada" },
    decision,
    replacement,
    reasons,
  };
}
