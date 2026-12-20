import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@reagenda/db";
import type { AlternativeProposal, CanonicalRole, DecisionRecord } from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { persistProposalReview } from "@reagenda/db/s4";
import { reviewProposal } from "@reagenda/engine/proposal-review";
import { toProposal } from "./records.ts";
import { nextSimulatedInstant } from "./simulated-clock.ts";
import { evaluateProposalBlocks } from "./supply.ts";

export type ProposalDecisionInput =
  | { action: "aprobar"; reason: string }
  | { action: "corregir"; frontId: string; reason: string }
  | { action: "rechazar"; reason: string };

export type ProposalDecisionResult =
  | { ok: true; proposal: AlternativeProposal; replacement: AlternativeProposal | null; decision: DecisionRecord }
  | { ok: false; status: 403 | 404 | 409 | 422; error: string };

const STALE_PROPOSAL = "La propuesta perdió vigencia. Revisa el faltante actualizado.";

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
  const saved = await persistProposalReview(db, {
    snapshot: result.snapshot,
    proposal: result.proposal,
    decision,
    replacement,
    correctedFrontId: input.action === "corregir" ? input.frontId : undefined,
  });
  if (saved === "conflicto") return { ok: false, status: 409, error: STALE_PROPOSAL };

  const decided = await db.alternativeProposalRecord.findUniqueOrThrow({ where: { proposalId } });
  return { ok: true, proposal: toProposal(decided, [decision]), replacement, decision };
};
