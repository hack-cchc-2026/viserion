import {
  casoCeroMocks,
  type ActorDirectoryEntry,
  type AuditEvent,
  type AlternativeProposal,
  type CanonicalRole,
  type DecisionAction,
  type DecisionRecord,
} from "@reagenda/db/contracts";

const { obraCargada, faltantePorBloque, respuestaInterpretada, propuesta, decision, eventoRegistro } = casoCeroMocks;

export const worksite = obraCargada;
export const evaluation = faltantePorBloque;
export const commitment = respuestaInterpretada;

export const SCENARIO_DATE = obraCargada.simulatedNow.slice(0, 10);
export const SCENARIO_OFFSET = obraCargada.simulatedNow.slice(-6);

function actorByRole(role: CanonicalRole): ActorDirectoryEntry {
  const actor = obraCargada.actors.find((item) => item.role === role);
  if (!actor) throw new Error(`Missing actor for role ${role}`);
  return actor;
}

export const viewer = actorByRole("site_manager");
export const admin = actorByRole("admin");
export const supplier = actorByRole("supplier");
export const subcontractor = actorByRole("subcontractor");
export const procurement = actorByRole("procurement");

export const FIRST_PROPOSAL_ID = "PROP-PTAB-01";
export const SECOND_PROPOSAL_ID = propuesta.proposalId;

const FIRST_FRONT_ID = "F-P4";
const firstProposalAt = `${SCENARIO_DATE}T08:16:00${SCENARIO_OFFSET}`;

export const secondProposal: AlternativeProposal = propuesta;

export const firstProposal: AlternativeProposal = {
  ...propuesta,
  proposalId: FIRST_PROPOSAL_ID,
  revision: evaluation.revision,
  recommendedFrontId: FIRST_FRONT_ID,
  reasons: [],
  alternatives: propuesta.alternatives.map((alternative) =>
    alternative.frontId === FIRST_FRONT_ID
      ? {
          ...alternative,
          eligible: true,
          checks: { ...alternative.checks, predecessorsReady: true, frontReleased: true },
          reasons: [
            "Misma especialidad de la cuadrilla TB (estructura metálica de tabiques, sin sustituir materiales).",
            "Perfiles metálicos libres en bodega por guía GD-5521.",
            "El plan no registra restricciones para el piso 4 el viernes 18.",
          ],
        }
      : alternative,
  ),
  evidence: {
    ...propuesta.evidence,
    revision: evaluation.revision,
    sourceRecordId: FIRST_PROPOSAL_ID,
    observedAt: firstProposalAt,
    receivedAt: firstProposalAt,
  },
};

export const correctionReasonExample =
  decision.decisions.find((item) => item.action === "corregir")?.reason ?? "El piso 4 no se puede.";

const decisionTemplate = decision.decisions[0];

export function buildDecision(input: {
  eventId: string;
  proposalId: string;
  actor: ActorDirectoryEntry;
  action: DecisionAction;
  reason: string;
  occurredAt: string;
  revision: number;
  resultingPlanVersion: number;
}): DecisionRecord {
  return {
    ...decisionTemplate,
    eventId: input.eventId,
    proposalId: input.proposalId,
    actorId: input.actor.actorId,
    role: input.actor.role,
    action: input.action,
    reason: input.reason,
    occurredAt: input.occurredAt,
    revision: input.revision,
    resultingPlanVersion: input.resultingPlanVersion,
    evidence: {
      ...decisionTemplate.evidence,
      revision: input.revision,
      sourceRecordId: input.eventId,
      observedAt: input.occurredAt,
      receivedAt: input.occurredAt,
      reportedBy: input.actor.actorId,
    },
  };
}

export const AGENT_ACTOR_ID = "agent";

export function auditSummaryTemplate(action: string) {
  return eventoRegistro.events.find((item) => item.action === action)?.summary ?? null;
}

const auditTemplate = eventoRegistro.events[0];

export function buildAuditEvent(input: {
  eventId: string;
  category: AuditEvent["category"];
  actorId: string;
  role: AuditEvent["role"];
  action: string;
  summary: string;
  reason: string | null;
  occurredAt: string;
  proposalId: string | null;
  revision: number;
  resultingPlanVersion: number;
}): AuditEvent {
  return {
    ...auditTemplate,
    ...input,
    workId: obraCargada.workId,
    workItemId: faltantePorBloque.workItemId,
    evidence: {
      ...auditTemplate.evidence,
      revision: input.revision,
      sourceRecordId: input.eventId,
      observedAt: input.occurredAt,
      receivedAt: input.occurredAt,
      reportedBy: input.actorId,
    },
  };
}
