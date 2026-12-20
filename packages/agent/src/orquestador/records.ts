import type { AlternativeProposalRecord, AuditEventRecord, DecisionEventRecord } from "@reagenda/db";
import type { AlternativeProposal, AuditEvent, DecisionAction, DecisionRecord } from "@reagenda/db/contracts";

const CLOSING_REASON_PREFIX: Partial<Record<DecisionAction, string>> = {
  corregir: "Corregida por terreno",
  rechazar: "Rechazada por terreno",
  declinar_cuadrilla: "Declinada por el subcontratista",
};

export const toDecision = (row: DecisionEventRecord): DecisionRecord => ({
  contractVersion: "1.1",
  eventId: row.eventId,
  workId: row.workId,
  workItemId: row.workItemId,
  proposalId: row.proposalId,
  revision: row.revision,
  actorId: row.actorId,
  role: row.role as DecisionRecord["role"],
  action: row.action as DecisionAction,
  reason: row.reason,
  occurredAt: row.occurredAt,
  evidence: JSON.parse(row.evidenceJson),
  resultingPlanVersion: row.resultingPlanVersion,
});

export const toDecisionRow = ({ contractVersion: _contractVersion, evidence, ...fields }: DecisionRecord) => ({
  ...fields,
  evidenceJson: JSON.stringify(evidence),
});

const closingReason = (proposalId: string, decisions: DecisionRecord[]): string[] => {
  const closing = decisions.filter((decision) => decision.proposalId === proposalId && CLOSING_REASON_PREFIX[decision.action]).at(-1);
  return closing ? [`${CLOSING_REASON_PREFIX[closing.action]}: ${closing.reason}`] : [];
};

export const toProposal = (row: AlternativeProposalRecord, decisions: DecisionRecord[]): AlternativeProposal => {
  const status = row.status as AlternativeProposal["status"];
  const closed = status === "invalidada" || status === "rechazada";
  return {
    contractVersion: "1.1",
    proposalId: row.proposalId,
    workId: row.workId,
    revision: row.revision,
    workItemId: row.workItemId,
    affectedAssignments: JSON.parse(row.affectedAssignmentsJson),
    recommendedFrontId: row.recommendedFrontId,
    alternatives: JSON.parse(row.alternativesJson),
    status,
    reasons: [...JSON.parse(row.reasonsJson), ...(closed ? closingReason(row.proposalId, decisions) : [])],
    evidence: JSON.parse(row.evidenceJson),
  };
};

export const toProposalRow = (proposal: AlternativeProposal) => ({
  proposalId: proposal.proposalId,
  workId: proposal.workId,
  revision: proposal.revision,
  workItemId: proposal.workItemId,
  affectedAssignmentsJson: JSON.stringify(proposal.affectedAssignments),
  recommendedFrontId: proposal.recommendedFrontId,
  alternativesJson: JSON.stringify(proposal.alternatives),
  status: proposal.status,
  reasonsJson: JSON.stringify(proposal.reasons),
  evidenceJson: JSON.stringify(proposal.evidence),
});

export const toAuditEvent = (row: AuditEventRecord): AuditEvent => ({
  eventId: row.eventId,
  workId: row.workId,
  workItemId: row.workItemId,
  proposalId: row.proposalId,
  revision: row.revision,
  category: row.category as AuditEvent["category"],
  actorId: row.actorId,
  role: row.role as AuditEvent["role"],
  action: row.action,
  summary: row.summary,
  reason: row.reason,
  occurredAt: row.occurredAt,
  evidence: JSON.parse(row.evidenceJson),
  resultingPlanVersion: row.resultingPlanVersion,
});

export const toAuditRow = ({ evidence, ...fields }: AuditEvent) => ({
  ...fields,
  evidenceJson: JSON.stringify(evidence),
});
