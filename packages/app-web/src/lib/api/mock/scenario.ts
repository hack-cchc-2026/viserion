import type { ActorDirectoryEntry, AlternativeProposal, AuditEvent, DecisionRecord, ProposalStatus } from "@reagenda/db/contracts";
import {
  admin,
  AGENT_ACTOR_ID,
  auditSummaryTemplate,
  buildAuditEvent,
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
import { joinWithAnd, plural } from "@/lib/format/text";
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
  audit: AuditEvent[];
  failControl: boolean;
};

export class ScenarioError extends Error {
  constructor(
    readonly status: 404 | 409 | 422 | 503,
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

function initialState(): ScenarioState {
  return {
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
    audit: [],
    failControl: false,
  };
}

const state: ScenarioState = initialState();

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

type AuditInput = {
  category: AuditEvent["category"];
  action: string;
  summary: string;
  occurredAt: string;
  actor?: ActorDirectoryEntry;
  reason?: string | null;
  proposalId?: string | null;
  revision?: number;
};

function audit({ actor, reason = null, proposalId = null, revision = evaluation.revision, ...input }: AuditInput) {
  const event = buildAuditEvent({
    ...input,
    eventId: nextId("EVT-LOG"),
    actorId: actor?.actorId ?? AGENT_ACTOR_ID,
    role: actor?.role ?? "agent",
    reason,
    proposalId,
    revision,
    resultingPlanVersion: state.planVersion,
  });
  state.audit.push(event);
  return event;
}

function aliasesOf(proposal: AlternativeProposal) {
  const ids = new Set(proposal.affectedAssignments);
  return joinWithAnd(evaluation.shortages.filter((item) => ids.has(item.assignmentId)).map((item) => item.aliasId ?? item.assignmentId));
}

function shortageSummary() {
  const short = evaluation.shortages.filter((item) => item.shortageQuantity > 0);
  const blocks = short.map(
    (item) => `${item.aliasId ?? item.assignmentId}: ${item.coveredByStock + item.coveredByProjection} de ${item.requiredQuantity}`,
  );
  const day = short[0] ? ` el ${longDay(short[0].date)}` : "";
  return `Faltan ${plural(evaluation.totalShortageQuantity, short[0]?.unit ?? "unidad")}${day} (${blocks.join(", ")}).`;
}

function auditProposal(proposal: AlternativeProposal, occurredAt: string) {
  audit({
    category: "propuesta",
    action: "proponer_frente",
    summary: `Leadway propuso mover ${aliasesOf(proposal)} al ${frontName(proposal.recommendedFrontId)} (${proposal.proposalId}).`,
    occurredAt,
    proposalId: proposal.proposalId,
    revision: proposal.revision,
  });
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
  audit({
    category: "carga",
    action: "cargar_obra",
    summary: auditSummaryTemplate("cargar_obra") ?? `Obra cargada como plan versión ${state.planVersion}.`,
    occurredAt: instant(0),
    actor: admin,
    revision: 1,
  });
  audit({
    category: "consulta",
    action: "consultar_proveedor",
    summary: `Leadway le preguntó a ${supplier.personaName} por la orden de compra de las ${total} planchas de ${evaluation.workItemId}.`,
    occurredAt: instant(0),
    revision: 1,
  });
}

function addReview() {
  state.reviewed = true;
  state.log.push(message(supplier.actorId, commitment.original, advanceTo(15)));
  audit({
    category: "compromiso",
    action: "interpretar_compromiso",
    summary: `${supplier.personaName} informó ${joinWithAnd(commitment.tranches.map((item) => `${plural(item.quantity, item.unit)} el ${longDay(item.date)}`))} sobre ${commitment.lineId}. Stock físico sin cambios (${evaluation.physicalStockOnHand ?? "sin dato"}).`,
    occurredAt: instant(state.minutes),
    actor: supplier,
  });
  const shortDate = evaluation.shortages.find((item) => item.shortageQuantity > 0)?.date ?? SCENARIO_DATE;
  state.log.push({
    entryId: nextId("ENT"),
    kind: "shortage",
    occurredAt: advanceTo(16),
    text: `Con esas entregas, el ${weekdayOf(shortDate)} la cuadrilla de tabiques se queda sin material. Esta es la cuenta:`,
    evaluation,
    commitment,
  });
  audit({
    category: "evaluacion",
    action: "calcular_faltante",
    summary: shortageSummary(),
    occurredAt: instant(state.minutes),
  });
  state.log.push({
    entryId: nextId("ENT"),
    kind: "proposal",
    occurredAt: instant(state.minutes),
    text: "Para que la cuadrilla no pierda la jornada, te propongo esto:",
    proposal: firstProposal,
  });
  auditProposal(firstProposal, instant(state.minutes));
}

function decisionSummary(proposalId: string, action: DecisionRecord["action"], actor: ActorDirectoryEntry) {
  const proposal = PROPOSALS[proposalId];
  const front = frontName(proposal?.recommendedFrontId ?? null);
  if (action === "corregir") return `${actor.personaName} descartó el ${front} y se invalidó ${proposalId}.`;
  if (action === "rechazar") return `${actor.personaName} rechazó ${proposalId}. El plan no cambia.`;
  if (action === "confirmar_cuadrilla") {
    return `${actor.personaName} confirmó la cuadrilla. Nace el plan versión ${state.planVersion}: ${proposal ? aliasesOf(proposal) : "los bloques"} pasan al ${front}.`;
  }
  return `${actor.personaName} aprobó mover al ${front} (${proposalId}). El plan sigue en versión ${state.planVersion} hasta la conformidad de ${subcontractor.personaName}.`;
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
  audit({
    category: action === "confirmar_cuadrilla" ? "plan" : "decision",
    action,
    summary: decisionSummary(proposalId, action, actor),
    occurredAt: record.occurredAt,
    actor,
    reason,
    proposalId,
    revision: record.revision,
  });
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
  auditProposal(secondProposal, instant(state.minutes));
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
  if (state.paused) {
    audit({
      category: "control",
      action: "revision_en_pausa",
      summary: "Se pidió una revisión con el agente en pausa. No se envió nada.",
      occurredAt: advanceTo(state.minutes + 1),
    });
  }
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

function recordControl(action: "pausar_agente" | "reanudar_agente", occurredAt: string) {
  state.paused = action === "pausar_agente";
  return audit({
    category: "control",
    action,
    summary: state.paused
      ? `${admin.personaName} pausó el agente. No se envían consultas, propuestas ni cambios mientras dure la pausa.`
      : `${admin.personaName} reanudó el agente.`,
    occurredAt,
    actor: admin,
  });
}

export function controlAgent(action: "pausar_agente" | "reanudar_agente") {
  if (state.failControl) {
    throw new ScenarioError(503, "El servidor no pudo guardar el cambio del agente.");
  }
  const wantsPause = action === "pausar_agente";
  if (state.paused === wantsPause) {
    throw new ScenarioError(409, wantsPause ? "El agente ya estaba en pausa." : "El agente ya estaba activo.");
  }
  const event = recordControl(action, advanceTo(state.minutes + 1));
  return { agentPaused: state.paused, event };
}

export function resetScenario(reason: string) {
  if (state.failControl) {
    throw new ScenarioError(503, "El servidor no pudo reiniciar la obra.");
  }
  Object.assign(state, initialState());
  const event = audit({
    category: "control",
    action: "reiniciar_obra",
    summary: `${admin.personaName} reinició la obra sintética. El plan vuelve a la versión ${state.planVersion} y el agente queda activo.`,
    occurredAt: instant(0),
    actor: admin,
    reason,
    revision: 1,
  });
  return {
    ok: true as const,
    workId: worksite.workId,
    planVersion: state.planVersion,
    revision: 1,
    simulatedNow: worksite.simulatedNow,
    restoredAt: event.occurredAt,
  };
}

export function snapshot() {
  return { ...state, log: [...state.log], audit: [...state.audit] };
}

export function hydrateFromUrl(search: string) {
  const params = new URLSearchParams(search);
  const step = Number(params.get("paso") ?? 1);
  state.failControl = params.get("falla") === "control";
  addAlert();
  if (step >= 1) addReview();
  if (step >= 2) addCorrection(correctionReasonExample);
  if (step >= 3) addApproval(SECOND_PROPOSAL_ID, "Apruebo la propuesta.");
  if (step >= 4) addConfirmation();
  if (params.get("pausa") === "1") recordControl("pausar_agente", advanceTo(state.minutes + 5));
}
