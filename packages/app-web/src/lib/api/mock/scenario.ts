import type { AlternativeProposal, DecisionRecord, ProposalStatus } from "@reagenda/db/contracts";
import {
  buildDecision,
  commitment,
  correctionReasonExample,
  evaluation,
  FIRST_PROPOSAL_ID,
  firstProposal,
  SCENARIO_DATE,
  SCENARIO_OFFSET,
  SECOND_PROPOSAL_ID,
  secondProposal,
  subcontractor,
  supplier,
  viewer,
  worksite,
} from "./fixtures";
import { AGENT_AUTHOR_ID, type ConversationEntry, type MessageEntry } from "@/lib/contracts/conversation.schemas";
import { joinWithAnd } from "@/lib/format/text";
import { longDay, weekdayOf } from "@/lib/format/dates";

type ClosingDecision = { action: "aprobar" | "rechazar"; proposalId: string; reason: string };

type ScenarioState = {
  minutes: number;
  eventCount: number;
  reviewed: boolean;
  correctionReason: string | null;
  closing: ClosingDecision | null;
  confirmed: boolean;
  paused: boolean;
  planVersion: number;
  log: ConversationEntry[];
  decisions: DecisionRecord[];
};

export class ScenarioError extends Error {
  constructor(
    readonly status: 404 | 409 | 422,
    message: string,
  ) {
    super(message);
  }
}

const CONFIRMATION_DELAY_MS = 5000;
const PROPOSALS: Record<string, AlternativeProposal> = {
  [FIRST_PROPOSAL_ID]: firstProposal,
  [SECOND_PROPOSAL_ID]: secondProposal,
};

const state: ScenarioState = {
  minutes: 0,
  eventCount: 0,
  reviewed: false,
  correctionReason: null,
  closing: null,
  confirmed: false,
  paused: false,
  planVersion: worksite.planVersion,
  log: [],
  decisions: [],
};

function instant(minutes: number) {
  const hours = String(8 + Math.floor(minutes / 60)).padStart(2, "0");
  const rest = String(minutes % 60).padStart(2, "0");
  return `${SCENARIO_DATE}T${hours}:${rest}:00${SCENARIO_OFFSET}`;
}

function advanceTo(minutes: number) {
  state.minutes = Math.max(state.minutes + 1, minutes);
  return instant(state.minutes);
}

function nextId(prefix: string) {
  state.eventCount += 1;
  return `${prefix}-${String(state.eventCount).padStart(3, "0")}`;
}

function message(authorId: string, text: string, occurredAt: string): MessageEntry {
  return { entryId: nextId("ENT"), kind: "message", occurredAt, authorId, text };
}

function frontName(frontId: string | null) {
  return worksite.fronts.find((front) => front.frontId === frontId)?.name.toLowerCase() ?? "otro frente";
}

function affectedDate(proposal: AlternativeProposal) {
  return evaluation.shortages.find((item) => item.assignmentId === proposal.affectedAssignments[0])?.date ?? SCENARIO_DATE;
}

export function currentProposalId() {
  return state.correctionReason ? SECOND_PROPOSAL_ID : FIRST_PROPOSAL_ID;
}

function statusOf(proposalId: string): ProposalStatus {
  if (proposalId === FIRST_PROPOSAL_ID && state.correctionReason) return "invalidada";
  if (!state.closing || state.closing.proposalId !== proposalId) return "propuesta";
  if (state.closing.action === "rechazar") return "rechazada";
  return state.confirmed ? "aplicada" : "espera_conformidad";
}

export function proposalWithStatus(proposalId: string): AlternativeProposal {
  const proposal = PROPOSALS[proposalId];
  if (!proposal) throw new ScenarioError(404, "La propuesta no existe.");
  const status = statusOf(proposalId);
  const closingReason =
    status === "invalidada"
      ? `Corregida por terreno: ${state.correctionReason}`
      : status === "rechazada"
        ? `Rechazada por terreno: ${state.closing?.reason}`
        : null;
  return {
    ...proposal,
    status,
    reasons: closingReason ? [...proposal.reasons, closingReason] : proposal.reasons,
  };
}

function addAlert() {
  const total = evaluation.shortages.reduce((sum, item) => sum + item.requiredQuantity, 0);
  const days = [...new Set(evaluation.shortages.map((item) => longDay(item.date)))];
  state.log.push(
    message(
      AGENT_AUTHOR_ID,
      `Las ${total} planchas de ${evaluation.workItemId} para los tabiques del ${joinWithAnd(days)} no tienen despacho confirmado. Le pregunto a ${supplier.personaName} por la orden de compra.`,
      instant(0),
    ),
  );
}

function addReview() {
  state.reviewed = true;
  state.log.push(message(supplier.actorId, commitment.original, advanceTo(15)));
  const shortDate = evaluation.shortages.find((item) => item.shortageQuantity > 0)?.date ?? SCENARIO_DATE;
  state.log.push({
    entryId: nextId("ENT"),
    kind: "shortage",
    occurredAt: advanceTo(16),
    text: `Con esas entregas, el ${weekdayOf(shortDate)} la cuadrilla de tabiques se queda sin material. Esta es la cuenta:`,
    evaluation,
    commitment,
  });
  state.log.push({
    entryId: nextId("ENT"),
    kind: "proposal",
    occurredAt: instant(state.minutes),
    text: "Para que la cuadrilla no pierda la jornada, te propongo esto:",
    proposal: firstProposal,
  });
}

function recordDecision(proposalId: string, action: DecisionRecord["action"], reason: string, actor = viewer) {
  const record = buildDecision({
    eventId: nextId("EVT-MOCK"),
    proposalId,
    actor,
    action,
    reason,
    occurredAt: instant(state.minutes),
    revision: PROPOSALS[proposalId]?.revision ?? evaluation.revision,
    resultingPlanVersion: state.planVersion,
  });
  state.decisions.push(record);
  return record;
}

function addCorrection(reason: string) {
  state.correctionReason = reason;
  state.log.push(message(viewer.actorId, reason, advanceTo(20)));
  const record = recordDecision(FIRST_PROPOSAL_ID, "corregir", reason);
  state.log.push({
    entryId: nextId("ENT"),
    kind: "proposal",
    occurredAt: advanceTo(21),
    text: `Entendido, descarto el ${frontName(firstProposal.recommendedFrontId)}. Revisé de nuevo los frentes y te propongo otro:`,
    proposal: secondProposal,
  });
  return record;
}

function addApproval(proposalId: string, reason: string) {
  state.closing = { action: "aprobar", proposalId, reason };
  state.log.push(message(viewer.actorId, reason, advanceTo(22)));
  const record = recordDecision(proposalId, "aprobar", reason);
  state.log.push(
    message(
      AGENT_AUTHOR_ID,
      `Listo. Le pedí conformidad a ${subcontractor.personaName}, subcontratista de la cuadrilla. El plan no cambia hasta que confirme.`,
      instant(state.minutes),
    ),
  );
  return record;
}

function addConfirmation() {
  const proposalId = state.closing?.proposalId;
  if (!proposalId || state.closing?.action !== "aprobar" || state.confirmed) return;
  const proposal = PROPOSALS[proposalId];
  const reason = `Confirmo, la cuadrilla va al ${frontName(proposal.recommendedFrontId)} el ${weekdayOf(affectedDate(proposal))}.`;
  state.log.push(message(subcontractor.actorId, reason, advanceTo(25)));
  state.confirmed = true;
  state.planVersion += 1;
  const confirmation = recordDecision(proposalId, "confirmar_cuadrilla", reason, subcontractor);
  const approval = state.decisions.find((item) => item.proposalId === proposalId && item.action === "aprobar");
  state.log.push({
    entryId: nextId("ENT"),
    kind: "plan_updated",
    occurredAt: instant(state.minutes),
    planVersion: state.planVersion,
    decisions: approval ? [approval, confirmation] : [confirmation],
  });
}

function addRejection(proposalId: string, reason: string) {
  state.closing = { action: "rechazar", proposalId, reason };
  state.log.push(message(viewer.actorId, reason, advanceTo(22)));
  const record = recordDecision(proposalId, "rechazar", reason);
  state.log.push(
    message(AGENT_AUTHOR_ID, "Rechazada. Quedó registrado con tu motivo y el plan no cambia.", instant(state.minutes)),
  );
  return record;
}

function ensureActive() {
  if (state.paused) throw new ScenarioError(409, "El agente está en pausa. No se envió nada y quedó registrado.");
}

export function review() {
  ensureActive();
  if (state.reviewed) return 0;
  const before = state.log.length;
  addReview();
  return state.log.length - before;
}

export function sendViewerMessage(text: string) {
  ensureActive();
  const entry = message(viewer.actorId, text, advanceTo(state.minutes + 1));
  state.log.push(entry);
  return entry;
}

export type DecisionInput =
  | { action: "aprobar"; reason: string }
  | { action: "rechazar"; reason: string }
  | { action: "corregir"; frontId: string; reason: string };

export function decide(proposalId: string, input: DecisionInput) {
  if (!PROPOSALS[proposalId]) throw new ScenarioError(404, "La propuesta no existe.");
  ensureActive();
  if (proposalId !== currentProposalId() || statusOf(proposalId) !== "propuesta") {
    throw new ScenarioError(409, "La propuesta perdió vigencia. Revisa el faltante actualizado.");
  }

  if (input.action === "corregir") {
    if (proposalId === SECOND_PROPOSAL_ID) {
      throw new ScenarioError(409, "No queda otro frente viable para proponer. Puedes aprobar o rechazar esta propuesta.");
    }
    const decision = addCorrection(input.reason);
    return { proposal: proposalWithStatus(proposalId), replacement: proposalWithStatus(SECOND_PROPOSAL_ID), decision };
  }

  if (input.action === "rechazar") {
    const decision = addRejection(proposalId, input.reason);
    return { proposal: proposalWithStatus(proposalId), replacement: null, decision };
  }

  const decision = addApproval(proposalId, input.reason);
  setTimeout(() => {
    if (!state.paused) addConfirmation();
  }, CONFIRMATION_DELAY_MS);
  return { proposal: proposalWithStatus(proposalId), replacement: null, decision };
}

export function snapshot() {
  return { ...state, log: [...state.log] };
}

export function hydrateFromUrl(search: string) {
  const params = new URLSearchParams(search);
  const step = Number(params.get("paso") ?? 1);
  state.paused = params.get("pausa") === "1";
  addAlert();
  if (step >= 1) addReview();
  if (step >= 2) addCorrection(correctionReasonExample);
  if (step >= 3) addApproval(SECOND_PROPOSAL_ID, "Apruebo la propuesta.");
  if (step >= 4) addConfirmation();
}
