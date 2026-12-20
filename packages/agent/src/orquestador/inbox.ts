import type { PrismaClient } from "@reagenda/db";
import type {
  AlternativeProposal,
  DecisionAction,
  DecisionRecord,
  ReadinessEvaluation,
  WorkItemRestriction,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { findAffectedCrew } from "@reagenda/engine";
import type { Compromiso } from "../compromiso.ts";
import { toDecision, toProposal } from "./records.ts";
import { currentSupply, evaluateWithSupply, evaluatedAtOf, type LineSupply } from "./supply.ts";
import { joinWithAnd, plural, weekdayAndDay } from "./text.ts";

export type NotificationKind =
  | "shortage"
  | "proposal"
  | "daily_report_missing"
  | "order_missing"
  | "warehouse_notice_missing"
  | "agent_paused";

export type NotificationStatus =
  | "short"
  | "open"
  | "blocked"
  | "awaiting"
  | "applied"
  | "rejected"
  | "at_risk"
  | "unknown"
  | "paused";

export type InboxNotification = {
  notificationId: string;
  workId: string;
  workItemId: string | null;
  kind: NotificationKind;
  status: NotificationStatus;
  title: string;
  summary: string;
  occurredAt: string;
  actorName: string;
  pending: boolean;
  evidence: { label: string; value: string }[];
  note: string | null;
  action: "open_chat" | "register_report" | null;
};

export type Inbox = {
  contractVersion: "1.1";
  workId: string;
  agentPaused: boolean;
  notifications: InboxNotification[];
};

const AGENT_NAME = "Leadway";
const PAUSE_ACTION = "pausar_agente";
const SUPPLIER_QUERY_ACTION = "consultar_proveedor";
const CLOSING_ACTIONS: readonly DecisionAction[] = ["corregir", "rechazar", "declinar_cuadrilla"];

type InboxContext = {
  snapshot: WorksiteSnapshot;
  viewerActorId: string;
  supply: LineSupply[];
  decisions: DecisionRecord[];
  proposals: AlternativeProposal[];
  supplierQueries: Map<string, { summary: string; occurredAt: string }>;
};

const personaNameOf = (snapshot: WorksiteSnapshot, actorId: string | null | undefined): string | null =>
  snapshot.actors.find((actor) => actor.actorId === actorId)?.personaName ?? null;

const frontNameOf = (snapshot: WorksiteSnapshot, frontId: string | null): string =>
  snapshot.fronts.find((front) => front.frontId === frontId)?.name.toLowerCase() ?? "otro frente";

const aliasesOf = (snapshot: WorksiteSnapshot, proposal: AlternativeProposal): string =>
  joinWithAnd(
    proposal.affectedAssignments.map(
      (assignmentId) => snapshot.plan.find((block) => block.assignmentId === assignmentId)?.aliasId ?? assignmentId,
    ),
  );

const ownerNote = (snapshot: WorksiteSnapshot, restriction: WorkItemRestriction): string | null => {
  const owner = snapshot.actors.find((actor) => actor.actorId === restriction.ownerId);
  return owner ? `Responsable: ${owner.personaName} (${owner.roleLabel}).` : null;
};

const commitmentOf = (context: InboxContext, workItemId: string): Compromiso | null =>
  context.supply.find((item) => item.requirement.workItemId === workItemId && item.commitment)?.commitment ?? null;

const currentProposalOf = (context: InboxContext, workItemId: string): AlternativeProposal | null =>
  context.proposals.filter((proposal) => proposal.workItemId === workItemId && proposal.status !== "invalidada").at(-1) ?? null;

const base = (
  context: InboxContext,
  evaluation: ReadinessEvaluation,
  restriction: WorkItemRestriction,
): Pick<InboxNotification, "notificationId" | "workId" | "workItemId" | "occurredAt" | "actorName" | "pending" | "evidence" | "note" | "action"> => ({
  notificationId: `NOT-${restriction.restrictionId}`,
  workId: context.snapshot.workId,
  workItemId: evaluation.workItemId,
  occurredAt: evaluation.evaluatedAt,
  actorName: AGENT_NAME,
  pending: false,
  evidence: [],
  note: ownerNote(context.snapshot, restriction),
  action: null,
});

const shortageNotification = (
  context: InboxContext,
  evaluation: ReadinessEvaluation,
  restriction: WorkItemRestriction,
): InboxNotification => {
  const { snapshot } = context;
  const short = evaluation.shortages.filter((block) => block.shortageQuantity > 0);
  const unit = short[0]?.unit ?? "unidad";
  const commitment = commitmentOf(context, evaluation.workItemId);
  const supplierName = personaNameOf(snapshot, commitment?.supplierId) ?? "el proveedor";
  const first = short[0];
  return {
    ...base(context, evaluation, restriction),
    kind: "shortage",
    status: "short",
    title: `Faltan ${plural(evaluation.totalShortageQuantity, unit)} para ${evaluation.workItemId}`,
    summary: `${joinWithAnd(short.map((block) => block.aliasId ?? block.assignmentId))}${first ? `, ${weekdayAndDay(first.date)} desde las ${first.startTime}` : ""}. Stock físico: ${evaluation.physicalStockOnHand ?? "sin dato"}.`,
    occurredAt: evaluatedAtOf(snapshot, commitment),
    pending: currentProposalOf(context, evaluation.workItemId)?.status === "propuesta",
    evidence: [
      ...(commitment
        ? [
            {
              label: `Respuesta de ${supplierName}`,
              value: joinWithAnd(commitment.tranches.map((tranche) => `${tranche.quantity} el ${weekdayAndDay(tranche.date)}`)),
            },
          ]
        : []),
      ...short.map((block) => ({
        label: `Bloque ${block.aliasId ?? block.assignmentId}`,
        value: `${block.coveredByStock + block.coveredByProjection} de ${plural(block.requiredQuantity, unit)}`,
      })),
    ],
    note: commitment ? "La cuenta completa está en el chat." : ownerNote(snapshot, restriction),
    action: commitment ? "open_chat" : null,
  };
};

const unconfirmedDispatchNotification = (
  context: InboxContext,
  evaluation: ReadinessEvaluation,
  restriction: WorkItemRestriction,
): InboxNotification => {
  const query = context.supplierQueries.get(evaluation.workItemId);
  return {
    ...base(context, evaluation, restriction),
    kind: "shortage",
    status: "at_risk",
    title: `${evaluation.workItemId} sin despacho confirmado`,
    summary: query?.summary ?? restriction.reason,
    occurredAt: query?.occurredAt ?? evaluation.evaluatedAt,
    action: query ? "open_chat" : null,
  };
};

const missingOrderNotification = (
  context: InboxContext,
  evaluation: ReadinessEvaluation,
  restriction: WorkItemRestriction,
): InboxNotification => ({
  ...base(context, evaluation, restriction),
  kind: "order_missing",
  status: "at_risk",
  title: `${evaluation.workItemId} no tiene orden de compra`,
  summary: restriction.reason,
});

const missingWarehouseNoticeNotification = (
  context: InboxContext,
  evaluation: ReadinessEvaluation,
  restriction: WorkItemRestriction,
): InboxNotification => ({
  ...base(context, evaluation, restriction),
  kind: "warehouse_notice_missing",
  status: "at_risk",
  title: `${evaluation.workItemId} sin aviso a bodega`,
  summary: restriction.reason,
});

const unverifiedDataNotification = (
  context: InboxContext,
  evaluation: ReadinessEvaluation,
  restriction: WorkItemRestriction,
): InboxNotification => ({
  ...base(context, evaluation, restriction),
  kind: "shortage",
  status: "unknown",
  title: `${evaluation.workItemId} por verificar`,
  summary: restriction.reason,
});

const RESTRICTION_NOTIFICATION: Record<
  WorkItemRestriction["type"],
  (context: InboxContext, evaluation: ReadinessEvaluation, restriction: WorkItemRestriction) => InboxNotification
> = {
  faltante_por_bloque: shortageNotification,
  sin_despacho_confirmado: unconfirmedDispatchNotification,
  sin_oc: missingOrderNotification,
  sin_aviso_recepcion: missingWarehouseNoticeNotification,
  dato_desconocido: unverifiedDataNotification,
  conflicto_evidencia: unverifiedDataNotification,
};

const proposalNotification = (context: InboxContext, proposal: AlternativeProposal): InboxNotification => {
  const { snapshot, viewerActorId, decisions } = context;
  const aliases = aliasesOf(snapshot, proposal);
  const front = frontNameOf(snapshot, proposal.recommendedFrontId);
  const ownerActorId = findAffectedCrew(snapshot, proposal)?.ownerActorId;
  const ownerName = personaNameOf(snapshot, ownerActorId) ?? "el subcontratista";
  const viewerIsOwner = ownerActorId === viewerActorId;
  const approval = decisions.filter((decision) => decision.proposalId === proposal.proposalId && decision.action === "aprobar").at(-1);
  const approver =
    approval?.actorId === viewerActorId ? "Aprobaste" : `${personaNameOf(snapshot, approval?.actorId) ?? "Terreno"} aprobó`;
  const closing = decisions
    .filter((decision) => decision.proposalId === proposal.proposalId && CLOSING_ACTIONS.includes(decision.action))
    .at(-1);
  const closingEvidence = closing ? [{ label: "Motivo", value: closing.reason }] : [];
  const shared = {
    notificationId: `NOT-${proposal.proposalId}`,
    workId: snapshot.workId,
    workItemId: proposal.workItemId,
    kind: "proposal" as const,
    occurredAt: proposal.evidence.observedAt,
    actorName: AGENT_NAME,
    pending: false,
    evidence: [{ label: "Propuesta", value: `Mover ${aliases} al ${front}` }],
    note: null,
    action: "open_chat" as const,
  };
  const byStatus: Record<AlternativeProposal["status"], Pick<InboxNotification, "status" | "title" | "summary"> & Partial<InboxNotification>> = {
    propuesta: {
      status: snapshot.control.agentPaused ? "blocked" : "open",
      title: `Propuesta por aprobar: mover ${aliases} al ${front}`,
      summary: snapshot.control.agentPaused
        ? "El agente está en pausa. No puedes aprobar hasta que administración lo reanude."
        : `Para que la cuadrilla no pierda la jornada. Nada cambia hasta que apruebes y ${ownerName} confirme.`,
      pending: true,
      note: proposal.evidence.source === "decision_terreno" ? "Reemplaza a la propuesta anterior, que terreno corrigió." : null,
    },
    espera_conformidad: viewerIsOwner
      ? {
          status: "awaiting",
          title: "Falta tu conformidad",
          summary: `${approver} mover ${aliases} al ${front}. El plan no cambia hasta que confirmes en el chat.`,
          pending: true,
        }
      : {
          status: "awaiting",
          title: `Esperando a ${ownerName}`,
          summary: `${approver} mover ${aliases} al ${front}. El plan no cambia hasta que ${ownerName} confirme.`,
        },
    aplicada: {
      status: "applied",
      title: `Plan actualizado a la versión ${snapshot.planVersion}`,
      summary: `${aliases} pasan al ${front}. Quedó registrado con la aprobación de terreno y la de ${ownerName}.`,
    },
    rechazada: {
      status: "rejected",
      title: "Propuesta rechazada",
      summary: "Quedó registrado con su motivo. El plan no cambia.",
      evidence: [...shared.evidence, ...closingEvidence],
    },
    invalidada: {
      status: "rejected",
      title: "Propuesta corregida",
      summary: "Terreno la corrigió. El plan no cambia.",
      evidence: [...shared.evidence, ...closingEvidence],
    },
  };
  return { ...shared, ...byStatus[proposal.status] };
};

const pausedNotification = (
  snapshot: WorksiteSnapshot,
  pause: { actorId: string; occurredAt: string } | null,
): InboxNotification => {
  const adminName = personaNameOf(snapshot, pause?.actorId);
  return {
    notificationId: "NOT-AGENT-PAUSED",
    workId: snapshot.workId,
    workItemId: null,
    kind: "agent_paused",
    status: "paused",
    title: adminName ? `${adminName} pausó el agente` : "El agente está en pausa",
    summary: "Leadway no envía consultas, propuestas ni cambios mientras dure la pausa. Solo administración lo reanuda.",
    occurredAt: pause?.occurredAt ?? snapshot.simulatedNow,
    actorName: adminName ?? "Administración",
    pending: false,
    evidence: [],
    note: null,
    action: null,
  };
};

export const buildInbox = async ({
  db,
  workId,
  viewerActorId,
}: {
  db: PrismaClient;
  workId: string;
  viewerActorId: string;
}): Promise<Inbox | null> => {
  const snapshot = await getCurrentWorksite(workId, db);
  if (!snapshot) return null;

  const supply = await currentSupply(db, snapshot);
  const evaluations = evaluateWithSupply(snapshot, supply);

  const decisions = (await db.decisionEventRecord.findMany({ where: { workId }, orderBy: { createdAt: "asc" } })).map(toDecision);
  const proposals = (await db.alternativeProposalRecord.findMany({ where: { workId }, orderBy: { createdAt: "asc" } })).map(
    (row) => toProposal(row, decisions),
  );
  const queryRows = await db.auditEventRecord.findMany({
    where: { workId, category: "consulta", action: SUPPLIER_QUERY_ACTION },
    orderBy: { createdAt: "asc" },
  });
  const pause = snapshot.control.agentPaused
    ? await db.auditEventRecord.findFirst({
        where: { workId, category: "control", action: PAUSE_ACTION },
        orderBy: { createdAt: "desc" },
        select: { actorId: true, occurredAt: true },
      })
    : null;

  const context: InboxContext = {
    snapshot,
    viewerActorId,
    supply,
    decisions,
    proposals,
    supplierQueries: new Map(queryRows.map((row) => [row.workItemId, { summary: row.summary, occurredAt: row.occurredAt }])),
  };

  const isSubcontractor = snapshot.actors.find((actor) => actor.actorId === viewerActorId)?.role === "subcontractor";
  const concernsViewer = (proposal: AlternativeProposal) =>
    !isSubcontractor ||
    ((proposal.status === "espera_conformidad" || proposal.status === "aplicada") &&
      findAffectedCrew(snapshot, proposal)?.ownerActorId === viewerActorId);
  const currentProposals = snapshot.workItems.flatMap((workItem) => {
    const proposal = currentProposalOf(context, workItem.workItemId);
    return proposal && concernsViewer(proposal) ? [proposalNotification(context, proposal)] : [];
  });
  const alerts = isSubcontractor
    ? []
    : evaluations.flatMap((evaluation) =>
        evaluation.restrictions.map((restriction) => RESTRICTION_NOTIFICATION[restriction.type](context, evaluation, restriction)),
      );

  return {
    contractVersion: "1.1",
    workId: snapshot.workId,
    agentPaused: snapshot.control.agentPaused,
    notifications: [
      ...(snapshot.control.agentPaused ? [pausedNotification(snapshot, pause)] : []),
      ...currentProposals,
      ...alerts.filter((alert) => alert.pending),
      ...alerts.filter((alert) => !alert.pending),
    ],
  };
};
