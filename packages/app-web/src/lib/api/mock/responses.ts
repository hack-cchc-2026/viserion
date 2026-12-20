import { evaluation, FIRST_PROPOSAL_ID, admin, procurement, SCENARIO_OFFSET, subcontractor, supplier, viewer, worksite } from "./fixtures";
import { currentProposalId, proposalWithStatus, snapshot } from "./scenario";
import type { AuditLogView } from "@/lib/contracts/admin.schemas";
import type { Conversation } from "@/lib/contracts/conversation.schemas";
import type { Inbox, InboxNotification } from "@/lib/contracts/inbox.schemas";
import { joinWithAnd, plural } from "@/lib/format/text";
import { longDay } from "@/lib/format/dates";

export function buildConversation(): Conversation {
  const state = snapshot();
  return {
    contractVersion: "1.1",
    workId: worksite.workId,
    workName: worksite.workName,
    viewerActorId: viewer.actorId,
    agentPaused: state.paused,
    planVersion: state.planVersion,
    actors: worksite.actors,
    fronts: worksite.fronts,
    crews: worksite.crews,
    entries: state.log.map((entry) =>
      entry.kind === "proposal" ? { ...entry, proposal: proposalWithStatus(entry.proposal.proposalId) } : entry,
    ),
  };
}

const shortBlocks = evaluation.shortages.filter((item) => item.shortageQuantity > 0);
const shortAliases = joinWithAnd(shortBlocks.map((item) => item.aliasId ?? item.assignmentId));
const firstShort = shortBlocks[0];
const unit = firstShort?.unit ?? "unidad";

function notification(
  input: Omit<InboxNotification, "workId" | "evidence" | "note" | "action"> &
    Partial<Pick<InboxNotification, "evidence" | "note" | "action">>,
): InboxNotification {
  return { workId: worksite.workId, evidence: [], note: null, action: null, ...input };
}

function shortageNotification(pending: boolean): InboxNotification {
  return notification({
    notificationId: "NOT-PTAB-SHORTAGE",
    workItemId: evaluation.workItemId,
    kind: "shortage",
    status: "short",
    title: `Faltan ${plural(evaluation.totalShortageQuantity, unit)} para ${evaluation.workItemId}`,
    summary: `${shortAliases}, ${firstShort ? `${longDay(firstShort.date)} desde las ${firstShort.startTime}` : ""}. Stock físico: ${evaluation.physicalStockOnHand ?? "sin dato"}.`,
    occurredAt: evaluation.evaluatedAt,
    actorName: "Leadway",
    pending,
    evidence: [
      { label: "Respuesta de " + supplier.personaName, value: "70 el miércoles 23 y 50 el martes 29" },
      ...shortBlocks.map((item) => ({
        label: `Bloque ${item.aliasId ?? item.assignmentId}`,
        value: `${item.coveredByStock + item.coveredByProjection} de ${item.requiredQuantity} ${unit}s`,
      })),
    ],
    note: "La cuenta completa está en el chat.",
    action: "open_chat",
  });
}

function proposalNotification(paused: boolean, planVersion: number): InboxNotification {
  const proposal = proposalWithStatus(currentProposalId());
  const front = worksite.fronts.find((item) => item.frontId === proposal.recommendedFrontId)?.name.toLowerCase() ?? "otro frente";
  const base = {
    notificationId: `NOT-${proposal.proposalId}`,
    workItemId: proposal.workItemId,
    kind: "proposal" as const,
    occurredAt: proposal.evidence.observedAt,
    actorName: "Leadway",
    action: "open_chat" as const,
    evidence: [{ label: "Propuesta", value: `Mover ${shortAliases} al ${front}` }],
  };
  if (proposal.status === "espera_conformidad") {
    return notification({ ...base, status: "awaiting", title: `Esperando a ${subcontractor.personaName}`, summary: `Aprobaste mover ${shortAliases} al ${front}. El plan no cambia hasta que ${subcontractor.personaName} confirme.`, pending: false });
  }
  if (proposal.status === "aplicada") {
    return notification({ ...base, status: "applied", title: `Plan actualizado a la versión ${planVersion}`, summary: `${shortAliases} pasan al ${front}. Quedó registrado con tu aprobación y la de ${subcontractor.personaName}.`, pending: false });
  }
  if (proposal.status === "rechazada") {
    return notification({ ...base, status: "rejected", title: "Propuesta rechazada", summary: "Quedó registrado con tu motivo. El plan no cambia.", pending: false });
  }
  return notification({
    ...base,
    status: paused ? "blocked" : "open",
    title: `Propuesta por aprobar: mover ${shortAliases} al ${front}`,
    summary: paused
      ? "El agente está en pausa. No puedes aprobar hasta que administración lo reanude."
      : `Para que la cuadrilla no pierda la jornada. Nada cambia hasta que apruebes y ${subcontractor.personaName} confirme.`,
    pending: true,
    note: proposal.proposalId === FIRST_PROPOSAL_ID ? null : "Reemplaza a la propuesta del piso 4, que corregiste.",
  });
}

const followUps: InboxNotification[] = [
  notification({
    notificationId: "NOT-PMOL-REPORT",
    workItemId: "P-MOL",
    kind: "daily_report_missing",
    status: "unknown",
    title: "Falta el parte diario de P-MOL",
    summary: "Sin parte, el avance de hoy queda desconocido, nunca en cero.",
    occurredAt: `2026-12-22T18:30:00${SCENARIO_OFFSET}`,
    actorName: "Leadway",
    pending: true,
    evidence: [{ label: "Límite del parte", value: worksite.control.dailyReportDeadline }],
    action: "register_report",
  }),
  notification({
    notificationId: "NOT-PCER-ORDER",
    workItemId: "P-CER",
    kind: "order_missing",
    status: "at_risk",
    title: "P-CER no tiene orden de compra",
    summary: "Está dentro de la ventana de anticipación y todavía no hay OC emitida.",
    occurredAt: worksite.simulatedNow,
    actorName: "Leadway",
    pending: false,
    note: `Seguimiento: Leadway avisó a ${procurement.personaName}.`,
  }),
  notification({
    notificationId: "NOT-PPIN-NOTICE",
    workItemId: "P-PIN",
    kind: "warehouse_notice_missing",
    status: "at_risk",
    title: "P-PIN sin aviso a bodega",
    summary: "El subcontratista suministra el material y no ha avisado la recepción a bodega.",
    occurredAt: worksite.simulatedNow,
    actorName: "Leadway",
    pending: false,
    note: "Seguimiento: Leadway le pidió el aviso a Diego.",
  }),
];

export function buildInbox(): Inbox {
  const state = snapshot();
  const proposalPending = state.reviewed && proposalWithStatus(currentProposalId()).status === "propuesta";
  const notifications: InboxNotification[] = [
    ...(state.paused
      ? [
          notification({
            notificationId: "NOT-AGENT-PAUSED",
            workItemId: null,
            kind: "agent_paused",
            status: "paused",
            title: `${admin.personaName} pausó el agente`,
            summary: "Leadway no envía consultas, propuestas ni cambios mientras dure la pausa. Solo administración lo reanuda.",
            occurredAt: `${worksite.simulatedNow.slice(0, 10)}T09:13:00${SCENARIO_OFFSET}`,
            actorName: admin.personaName,
            pending: false,
          }),
        ]
      : []),
    ...(state.reviewed
      ? [proposalNotification(state.paused, state.planVersion), shortageNotification(proposalPending)]
      : [
          notification({
            notificationId: "NOT-PTAB-UNCONFIRMED",
            workItemId: evaluation.workItemId,
            kind: "shortage",
            status: "at_risk",
            title: `${evaluation.workItemId} sin despacho confirmado`,
            summary: `Leadway le preguntó a ${supplier.personaName} por la orden de compra. Te avisa cuando responda.`,
            occurredAt: worksite.simulatedNow,
            actorName: "Leadway",
            pending: false,
            action: "open_chat",
          }),
        ]),
    ...followUps,
  ];
  return { contractVersion: "1.1", workId: worksite.workId, agentPaused: state.paused, notifications };
}

export function buildAuditLog(): AuditLogView {
  const state = snapshot();
  return {
    contractVersion: "1.1",
    workId: worksite.workId,
    workName: worksite.workName,
    workItemId: evaluation.workItemId,
    currentPlanVersion: state.planVersion,
    agentPaused: state.paused,
    actors: worksite.actors,
    events: state.audit,
  };
}
