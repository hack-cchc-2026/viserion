import type {
  AlternativeProposal,
  DecisionRecord,
  WorksiteSnapshot,
} from "../contracts/v1.1";
import type { PrismaClient } from "../generated/prisma/client";
import { frontLabel, moveLabel } from "./labels";

class ReviewConflict extends Error {}

export interface PersistReviewInput {
  snapshot: WorksiteSnapshot;
  proposal: AlternativeProposal;
  decision: DecisionRecord;
  replacement: AlternativeProposal | null;
  correctedFrontId?: string;
}

/**
 * Persiste en una sola transacción el resultado de `reviewProposal` (S4 · plan 3.2a):
 * corregir (invalida propuesta, marca frente no liberado, sube revisión y crea reemplazo),
 * aprobar (espera_conformidad manteniendo planVersion) o rechazar (cierra con motivo).
 */
export async function persistProposalReview(
  db: Pick<PrismaClient, "$transaction">,
  {
    snapshot,
    proposal,
    decision,
    replacement,
    correctedFrontId,
  }: PersistReviewInput,
): Promise<"guardada" | "conflicto"> {
  const { workId, planVersion, revision, evidence } = snapshot;
  const { proposalId, workItemId } = proposal;

  if (
    proposal.workId !== workId ||
    decision.workId !== workId ||
    decision.proposalId !== proposalId ||
    decision.workItemId !== workItemId ||
    decision.revision !== proposal.revision ||
    decision.resultingPlanVersion !== planVersion
  ) {
    return "conflicto";
  }

  const expectedStatuses = new Set(["invalidada", "espera_conformidad", "rechazada"]);
  if (!expectedStatuses.has(proposal.status)) {
    return "conflicto";
  }

  if (decision.action === "corregir") {
    if (
      proposal.status !== "invalidada" ||
      revision !== proposal.revision + 1 ||
      !correctedFrontId
    ) {
      return "conflicto";
    }
  } else if (decision.action === "aprobar") {
    if (
      proposal.status !== "espera_conformidad" ||
      revision !== proposal.revision ||
      (!proposal.recommendedFrontId && !(proposal.optionId && proposal.moves?.length))
    ) {
      return "conflicto";
    }
  } else if (decision.action === "rechazar") {
    if (proposal.status !== "rechazada" || revision !== proposal.revision) {
      return "conflicto";
    }
  } else {
    return "conflicto";
  }

  try {
    await db.$transaction(async (tx) => {
      const claimed = await tx.alternativeProposalRecord.updateMany({
        where: {
          proposalId,
          workId,
          workItemId,
          revision: proposal.revision,
          status: "propuesta",
        },
        data: {
          status: proposal.status,
          recommendedFrontId: proposal.recommendedFrontId,
        },
      });
      if (claimed.count !== 1) throw new ReviewConflict();

      if (decision.action === "corregir") {
        const advanced = await tx.work.updateMany({
          where: {
            workId,
            revision: proposal.revision,
            planVersion,
            agentPaused: false,
          },
          data: {
            revision,
            source: evidence.source,
            sourceRecordId: evidence.sourceRecordId,
            observedAt: evidence.observedAt,
            receivedAt: evidence.receivedAt,
            reportedBy: evidence.reportedBy,
            verificationStatus: evidence.verificationStatus,
            validUntil: evidence.validUntil ?? null,
          },
        });
        if (advanced.count !== 1) throw new ReviewConflict();

        await tx.workFront.updateMany({
          where: { workId, frontId: correctedFrontId },
          data: { released: false, releaseNote: decision.reason },
        });
        await tx.workAssignment.updateMany({
          where: { workId, frontId: correctedFrontId, isCandidate: true },
          data: { released: false },
        });
      } else {
        const activeWork = await tx.work.findFirst({
          where: {
            workId,
            revision: proposal.revision,
            planVersion,
            agentPaused: false,
          },
          select: { workId: true },
        });
        if (!activeWork) throw new ReviewConflict();
      }

      const {
        contractVersion: _contractVersion,
        evidence: detail,
        ...decisionFields
      } = decision;
      const decisionData = {
        ...decisionFields,
        evidenceJson: JSON.stringify(detail),
      };

      await tx.decisionEventRecord.create({ data: decisionData });

      const summary =
        decision.action === "corregir"
          ? `Terreno indicó que el ${frontLabel(snapshot, correctedFrontId)} no se puede usar. La propuesta anterior queda sin efecto.`
          : decision.action === "aprobar"
            ? `Terreno aprobó ${moveLabel(snapshot, proposal.affectedAssignments, proposal.recommendedFrontId)}. El plan sigue en la versión ${planVersion} hasta que confirme el subcontratista.`
            : `Terreno rechazó la propuesta. El plan sigue en la versión ${planVersion}.`;

      await tx.auditEventRecord.create({
        data: {
          ...decisionData,
          category: "decision",
          summary,
        },
      });

      if (replacement) {
        await tx.alternativeProposalRecord.create({
          data: {
            proposalId: replacement.proposalId,
            workId: replacement.workId,
            revision: replacement.revision,
            workItemId: replacement.workItemId,
            affectedAssignmentsJson: JSON.stringify(
              replacement.affectedAssignments,
            ),
            recommendedFrontId: replacement.recommendedFrontId,
            alternativesJson: JSON.stringify(replacement.alternatives),
            status: replacement.status,
            reasonsJson: JSON.stringify(replacement.reasons),
            evidenceJson: JSON.stringify(replacement.evidence),
          },
        });

        await tx.auditEventRecord.create({
          data: {
            eventId: `EVT-${replacement.proposalId}`,
            workId: replacement.workId,
            workItemId: replacement.workItemId,
            proposalId: replacement.proposalId,
            revision: replacement.revision,
            category: "propuesta",
            actorId: "agente",
            role: "agent",
            action: "proponer_alternativa",
            summary: `Nueva propuesta: ${moveLabel(snapshot, replacement.affectedAssignments, replacement.recommendedFrontId)}.`,
            reason: null,
            occurredAt: replacement.evidence.observedAt,
            evidenceJson: JSON.stringify(replacement.evidence),
            resultingPlanVersion: planVersion,
          },
        });
      }
    });
  } catch (error) {
    if (error instanceof ReviewConflict) return "conflicto";
    throw error;
  }

  return "guardada";
}
