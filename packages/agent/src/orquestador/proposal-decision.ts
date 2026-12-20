import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@reagenda/db";
import type { AlternativeProposal, AuditEvent, CanonicalRole, DecisionRecord, WorksiteSnapshot } from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { findAffectedCrew } from "@reagenda/engine";
import { reviewProposal } from "@reagenda/engine/proposal-review";
import { toAuditRow, toDecisionRow, toProposal, toProposalRow } from "./records.ts";
import { nextSimulatedInstant } from "./simulated-clock.ts";
import { evaluateProposalBlocks } from "./supply.ts";
import { joinWithAnd } from "./text.ts";

export type ProposalDecisionInput =
  | { action: "aprobar"; reason: string }
  | { action: "corregir"; frontId: string; reason: string }
  | { action: "rechazar"; reason: string };

export type ProposalDecisionResult =
  | { ok: true; proposal: AlternativeProposal; replacement: AlternativeProposal | null; decision: DecisionRecord }
  | { ok: false; status: 403 | 404 | 409 | 422; error: string };

const STALE_PROPOSAL = "La propuesta perdió vigencia. Revisa el faltante actualizado.";
const AGENT_ACTOR_ID = "agente";

class DecisionConflict extends Error {}

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";

type SummaryContext = {
  personaName: string;
  frontName: string;
  aliases: string;
  planVersion: number;
  ownerName: string;
  hasReplacement: boolean;
};

const DECISION_SUMMARY: Record<ProposalDecisionInput["action"], (context: SummaryContext) => string> = {
  aprobar: ({ personaName, aliases, frontName, planVersion, ownerName }) =>
    `${personaName} aprobó mover ${aliases} al ${frontName}. El plan sigue en versión ${planVersion} hasta la conformidad de ${ownerName}.`,
  rechazar: ({ personaName, aliases, frontName }) =>
    `${personaName} rechazó mover ${aliases} al ${frontName}. El plan no cambia.`,
  corregir: ({ personaName, frontName, hasReplacement }) =>
    `${personaName} descartó el ${frontName} y la propuesta quedó invalidada.${hasReplacement ? "" : " No queda otro frente viable."}`,
};

const frontNameOf = (snapshot: WorksiteSnapshot, frontId: string | null): string =>
  snapshot.fronts.find((front) => front.frontId === frontId)?.name.toLowerCase() ?? "otro frente";

const aliasesOf = (snapshot: WorksiteSnapshot, proposal: AlternativeProposal): string =>
  joinWithAnd(
    proposal.affectedAssignments.map(
      (assignmentId) => snapshot.plan.find((block) => block.assignmentId === assignmentId)?.aliasId ?? assignmentId,
    ),
  );

const replacementEvent = (replacement: AlternativeProposal, occurredAt: string, planVersion: number): AuditEvent => ({
  eventId: `EVT-${replacement.proposalId}`,
  workId: replacement.workId,
  workItemId: replacement.workItemId,
  proposalId: replacement.proposalId,
  revision: replacement.revision,
  category: "propuesta",
  actorId: AGENT_ACTOR_ID,
  role: "agent",
  action: "proponer_alternativa",
  summary: `Propuesta para ${replacement.affectedAssignments.join(" y ")}: ${replacement.recommendedFrontId ?? "terreno elige frente"}.`,
  reason: null,
  occurredAt,
  evidence: replacement.evidence,
  resultingPlanVersion: planVersion,
});

export const decideProposal = async ({
  db,
  actor,
  proposalId,
  input,
}: {
  db: PrismaClient;
  actor: { actorId: string; role: CanonicalRole; workId: string };
  proposalId: string;
  input: ProposalDecisionInput;
}): Promise<ProposalDecisionResult> => {
  const { workId, actorId } = actor;
  if (actor.role !== "site_manager") {
    return { ok: false, status: 403, error: "Solo terreno de esta obra puede revisar la propuesta." };
  }
  const snapshot = await getCurrentWorksite(workId, db);
  if (!snapshot) return { ok: false, status: 404, error: `La obra ${workId} aún no ha sido cargada.` };

  const row = await db.alternativeProposalRecord.findUnique({ where: { proposalId } });
  if (!row || row.workId !== workId) return { ok: false, status: 404, error: "La propuesta no existe." };
  const proposal = toProposal(row, []);

  const evaluation = await evaluateProposalBlocks(db, snapshot, proposal);
  if (!evaluation) return { ok: false, status: 409, error: STALE_PROPOSAL };

  const occurredAt = await nextSimulatedInstant(db, workId);
  if (!occurredAt) return { ok: false, status: 404, error: `La obra ${workId} aún no ha sido cargada.` };

  const result = reviewProposal(snapshot, evaluation, proposal, { actorId, workId }, {
    ...input,
    eventId: `EVT-DEC-${randomUUID().slice(0, 8)}`,
    occurredAt,
  });
  if (!result.ok) return { ok: false, status: result.status, error: result.reason };

  const { decision, replacement } = result;
  const next = result.snapshot;
  const decidedFrontId = input.action === "corregir" ? input.frontId : result.proposal.recommendedFrontId;
  const owner = snapshot.actors.find((entry) => entry.actorId === findAffectedCrew(snapshot, proposal)?.ownerActorId);
  const decisionEvent: AuditEvent = {
    eventId: decision.eventId,
    workId,
    workItemId: decision.workItemId,
    proposalId,
    revision: decision.revision,
    category: "decision",
    actorId,
    role: decision.role,
    action: decision.action,
    summary: DECISION_SUMMARY[input.action]({
      personaName: snapshot.actors.find((entry) => entry.actorId === actorId)?.personaName ?? actorId,
      frontName: frontNameOf(snapshot, decidedFrontId),
      aliases: aliasesOf(snapshot, proposal),
      planVersion: snapshot.planVersion,
      ownerName: owner?.personaName ?? "el subcontratista",
      hasReplacement: replacement !== null,
    }),
    reason: decision.reason,
    occurredAt: decision.occurredAt,
    evidence: decision.evidence,
    resultingPlanVersion: decision.resultingPlanVersion,
  };

  try {
    await db.$transaction(async (tx) => {
      const claimed = await tx.alternativeProposalRecord.updateMany({
        where: { proposalId, workId, revision: proposal.revision, status: "propuesta" },
        data: { status: result.proposal.status, recommendedFrontId: result.proposal.recommendedFrontId },
      });
      if (claimed.count !== 1) throw new DecisionConflict();

      const advanced = await tx.work.updateMany({
        where: { workId, revision: snapshot.revision, planVersion: snapshot.planVersion, agentPaused: false },
        data: {
          revision: next.revision,
          source: next.evidence.source,
          sourceRecordId: next.evidence.sourceRecordId,
          observedAt: next.evidence.observedAt,
          receivedAt: next.evidence.receivedAt,
          reportedBy: next.evidence.reportedBy,
          verificationStatus: next.evidence.verificationStatus,
          validUntil: next.evidence.validUntil ?? null,
        },
      });
      if (advanced.count !== 1) throw new DecisionConflict();

      for (const front of next.fronts) {
        const before = snapshot.fronts.find((item) => item.frontId === front.frontId);
        if (before?.released === front.released && before?.releaseNote === front.releaseNote) continue;
        await tx.workFront.update({
          where: { workId_frontId: { workId, frontId: front.frontId } },
          data: { released: front.released, releaseNote: front.releaseNote ?? null },
        });
      }

      await tx.decisionEventRecord.create({ data: toDecisionRow(decision) });
      await tx.auditEventRecord.create({ data: toAuditRow(decisionEvent) });
      if (replacement) {
        await tx.alternativeProposalRecord.create({ data: toProposalRow(replacement) });
        await tx.auditEventRecord.create({
          data: toAuditRow(replacementEvent(replacement, decision.occurredAt, snapshot.planVersion)),
        });
      }
    });
  } catch (error) {
    if (error instanceof DecisionConflict || isUniqueViolation(error)) return { ok: false, status: 409, error: STALE_PROPOSAL };
    throw error;
  }

  const decided = await db.alternativeProposalRecord.findUniqueOrThrow({ where: { proposalId } });
  return { ok: true, proposal: toProposal(decided, [decision]), replacement, decision };
};
