import "server-only";
import { randomUUID } from "node:crypto";
import {
  compromisoVigente,
  compromisosDeLinea,
  entregasDelCompromiso,
  sumarMinutos,
} from "@reagenda/agent";
import { prisma, type PrismaClient } from "@reagenda/db";
import type {
  AlternativeProposal,
  CanonicalRole,
  DeliveryCommitment,
  ReadinessEvaluation,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { persistProposalReview } from "@reagenda/db/s4";
import { findAffectedCrew } from "@reagenda/engine";
import { calcularCobertura } from "@reagenda/engine/cobertura";
import { reviewProposal } from "@reagenda/engine/proposal-review";
import type { Inbox, InboxNotification } from "@/lib/contracts/inbox.schemas";
import type {
  ProposalDecisionRequest,
  ProposalDecisionResponse,
} from "@/lib/contracts/proposal-decision.schemas";
import { longDay } from "@/lib/format/dates";
import { joinWithAnd, plural } from "@/lib/format/text";

export type S4ServiceResult<T> =
  | { ok: true; status: 200; data: T }
  | { ok: false; status: 403 | 404 | 409 | 422; error: string };

function deserializeProposal(row: {
  proposalId: string;
  workId: string;
  revision: number;
  workItemId: string;
  affectedAssignmentsJson: string;
  recommendedFrontId: string | null;
  alternativesJson: string;
  status: string;
  reasonsJson: string;
  evidenceJson: string;
}): AlternativeProposal {
  return {
    contractVersion: "1.1",
    proposalId: row.proposalId,
    workId: row.workId,
    revision: row.revision,
    workItemId: row.workItemId,
    affectedAssignments: JSON.parse(row.affectedAssignmentsJson) as string[],
    recommendedFrontId: row.recommendedFrontId,
    alternatives: JSON.parse(
      row.alternativesJson,
    ) as AlternativeProposal["alternatives"],
    status: row.status as AlternativeProposal["status"],
    reasons: JSON.parse(row.reasonsJson) as string[],
    evidence: JSON.parse(row.evidenceJson) as AlternativeProposal["evidence"],
  };
}

async function computeWorkItemEvaluation(
  db: PrismaClient,
  snapshot: WorksiteSnapshot,
  workItemId: string,
): Promise<{
  evaluation: ReadinessEvaluation | null;
  commitment: DeliveryCommitment | null;
}> {
  const requirementIds = new Set(
    snapshot.requirements
      .filter((req) => req.workItemId === workItemId)
      .map((req) => req.requirementId),
  );

  for (const line of snapshot.purchaseOrderLines) {
    if (!line.lineId) continue;
    const alloc = line.allocations.find((a) =>
      requirementIds.has(a.requirementId),
    );
    if (!alloc) continue;

    const requerimiento = snapshot.requirements.find(
      (req) => req.requirementId === alloc.requirementId,
    );
    if (!requerimiento) continue;

    const asignaciones = snapshot.plan.filter(
      (item) => item.requirementId === requerimiento.requirementId,
    );
    if (asignaciones.length === 0) continue;

    const recibidos = await compromisosDeLinea(db, snapshot.workId, line.lineId);
    const vigente = compromisoVigente(recibidos);
    if (!vigente) continue;

    const stock = snapshot.inventory.find(
      (item) =>
        item.materialId === requerimiento.materialId &&
        item.unit === requerimiento.unit,
    );
    const fisico = stock?.onHand ?? 0;
    const reservado = (stock?.reserved ?? []).reduce(
      (total, item) => total + item.quantity,
      0,
    );

    const { bloques, faltanteTotal } = calcularCobertura({
      asignaciones,
      requerimiento,
      stockLibre: Math.max(0, fisico - reservado),
      entregas: entregasDelCompromiso(vigente, {
        requerimiento,
        control: snapshot.control,
      }),
    });

    const evaluatedAt = vigente.evidence.receivedAt;
    const evaluation: ReadinessEvaluation = {
      contractVersion: snapshot.contractVersion,
      workId: snapshot.workId,
      workItemId,
      revision: snapshot.revision,
      evaluatedAt,
      readiness: faltanteTotal > 0 ? "rojo" : "verde",
      progress: null,
      deviation: null,
      physicalStockOnHand: stock?.onHand ?? null,
      materials: [{
        requirementId: requerimiento.requirementId,
        materialId: requerimiento.materialId,
        materialName: requerimiento.materialName,
        technicalDescription: requerimiento.technicalDescription,
        unit: requerimiento.unit,
        suppliedBy: requerimiento.suppliedBy,
        readiness: faltanteTotal > 0 ? "rojo" : "verde",
        totalShortageQuantity: faltanteTotal,
        shortages: bloques,
        concurrentDemands: [],
        restrictions: [],
      }],
      totalShortageQuantity: faltanteTotal,
      shortages: bloques,
      restrictions: [],
      evidence: {
        workId: snapshot.workId,
        revision: snapshot.revision,
        source: "motor_reglas_s1",
        sourceRecordId: `EVAL-${workItemId}-REV${snapshot.revision}`,
        observedAt: evaluatedAt,
        receivedAt: evaluatedAt,
        reportedBy: "motor",
        verificationStatus: "verificado",
        validUntil: null,
      },
    };
    return { evaluation, commitment: vigente };
  }

  return { evaluation: null, commitment: null };
}

/**
 * Ejecuta y persiste una decisión de terreno sobre una propuesta vigente (S4 · plan 3.2a).
 */
export async function decideWorksiteProposal({
  db = prisma,
  proposalId,
  actor,
  input,
}: {
  db?: PrismaClient;
  proposalId: string;
  actor: { actorId: string; role: CanonicalRole; workId: string };
  input: ProposalDecisionRequest;
}): Promise<S4ServiceResult<ProposalDecisionResponse>> {
  // add-live-multiuser-chat 3.1: la conformidad del subcontratista la atiende decideProposal (@reagenda/agent).
  if (input.action === "confirmar_cuadrilla" || input.action === "declinar_cuadrilla") {
    return { ok: false, status: 422, error: "Esta acción se registra desde la ruta de decisiones del chat." };
  }
  const snapshot = await getCurrentWorksite(actor.workId, db);
  if (!snapshot) {
    return {
      ok: false,
      status: 404,
      error: `La obra ${actor.workId} aún no ha sido cargada.`,
    };
  }

  const proposalRow = await db.alternativeProposalRecord.findFirst({
    where: { proposalId, workId: actor.workId },
  });
  if (!proposalRow) {
    return {
      ok: false,
      status: 404,
      error: `No se encontró la propuesta ${proposalId}.`,
    };
  }

  const proposal = deserializeProposal(proposalRow);
  const { evaluation } = await computeWorkItemEvaluation(
    db,
    snapshot,
    proposal.workItemId,
  );
  if (!evaluation) {
    return {
      ok: false,
      status: 409,
      error:
        "No hay una evaluación de faltante vigente para revisar esta propuesta.",
    };
  }

  const eventId = `EVT-DEC-${randomUUID().slice(0, 8).toUpperCase()}`;
  // Hora simulada de la obra, como el resto del registro, y siempre después de la propuesta que
  // se decide: así el chat y el historial reconstruido quedan en orden (antes usaba la hora real).
  // Corrección de Oscar en la prueba del ciclo completo; pendiente de revisión de Nico.
  const lastInstant =
    Date.parse(proposal.evidence.observedAt) > Date.parse(snapshot.simulatedNow)
      ? proposal.evidence.observedAt
      : snapshot.simulatedNow;
  const occurredAt = sumarMinutos(lastInstant, 1);

  const reviewed = reviewProposal(
    snapshot,
    evaluation,
    proposal,
    { actorId: actor.actorId, workId: actor.workId },
    input.action === "corregir"
      ? {
          action: "corregir",
          frontId: input.frontId,
          reason: input.reason,
          eventId,
          occurredAt,
        }
      : {
          action: input.action,
          reason: input.reason,
          eventId,
          occurredAt,
        },
  );

  if (!reviewed.ok) {
    return { ok: false, status: reviewed.status, error: reviewed.reason };
  }

  const saved = await persistProposalReview(db, {
    snapshot: reviewed.snapshot,
    proposal: reviewed.proposal,
    decision: reviewed.decision,
    replacement: reviewed.replacement,
    correctedFrontId: input.action === "corregir" ? input.frontId : undefined,
  });

  if (saved === "conflicto") {
    return {
      ok: false,
      status: 409,
      error:
        "La obra o la propuesta cambió antes de guardar. Actualiza e inténtalo de nuevo.",
    };
  }

  return {
    ok: true,
    status: 200,
    data: {
      proposal: reviewed.proposal,
      replacement: reviewed.replacement,
      decision: reviewed.decision,
    },
  };
}

/**
 * Construye la bandeja real de la obra desde SQLite (GET /api/inbox · S1 + S4).
 */
export async function buildWorksiteInbox({
  db = prisma,
  workId,
}: {
  db?: PrismaClient;
  workId: string;
}): Promise<Inbox | null> {
  const snapshot = await getCurrentWorksite(workId, db);
  if (!snapshot) return null;

  const primaryWorkItem =
    snapshot.workItems.find((item) => item.workItemId === "P-TAB") ??
    snapshot.workItems[0];
  const workItemId = primaryWorkItem?.workItemId ?? "P-TAB";
  const admin = snapshot.actors.find((actor) => actor.role === "admin");
  const supplier = snapshot.actors.find((actor) => actor.role === "supplier");

  const notifications: InboxNotification[] = [];

  if (snapshot.control.agentPaused) {
    const pauseAudit = await db.auditEventRecord.findFirst({
      where: { workId, action: "pausar_agente" },
      orderBy: { createdAt: "desc" },
    });
    notifications.push({
      notificationId: "NOT-AGENT-PAUSED",
      workId,
      workItemId: null,
      kind: "agent_paused",
      status: "paused",
      title: `${admin?.personaName ?? "Administración"} pausó el agente`,
      summary:
        "Leadway no envía consultas, propuestas ni cambios mientras dure la pausa. Solo administración lo reanuda.",
      occurredAt: pauseAudit?.occurredAt ?? snapshot.simulatedNow,
      actorName: admin?.personaName ?? "Administración",
      pending: false,
      evidence: [],
      note: null,
      action: null,
    });
  }

  const baselineRow = await db.worksiteBaseline.findUnique({
    where: { workId },
  });
  const baseline = baselineRow
    ? (JSON.parse(baselineRow.snapshotJson) as WorksiteSnapshot)
    : snapshot;

  const { evaluation, commitment } = await computeWorkItemEvaluation(
    db,
    baseline,
    workItemId,
  );

  const proposalRows = await db.alternativeProposalRecord.findMany({
    where: { workId, workItemId },
    orderBy: { createdAt: "asc" },
  });
  const latestProposal =
    proposalRows.length > 0
      ? deserializeProposal(proposalRows[proposalRows.length - 1]!)
      : null;
  // Quien confirma es el dueño de la cuadrilla afectada (Luis para TB), igual que en el motor.
  // Antes se tomaba el primer subcontratista del directorio, que ahora es Diego (pintura).
  // Corrección de Oscar en la prueba del ciclo completo; pendiente de revisión de Nico.
  const affectedCrew = latestProposal
    ? findAffectedCrew(baseline, latestProposal)
    : undefined;
  const subcontractor = snapshot.actors.find(
    (actor) =>
      actor.role === "subcontractor" &&
      actor.actorId === affectedCrew?.ownerActorId,
  );

  if (evaluation && commitment) {
    const shortBlocks = evaluation.shortages.filter(
      (item) => item.shortageQuantity > 0,
    );
    const shortAliases = joinWithAnd(
      shortBlocks.map((item) => item.aliasId ?? item.assignmentId),
    );
    const firstShort = shortBlocks[0];
    const unit = firstShort?.unit ?? "plancha";

    if (latestProposal) {
      const frontName =
        snapshot.fronts
          .find((item) => item.frontId === latestProposal.recommendedFrontId)
          ?.name.toLowerCase() ?? "otro frente";
      const subName = subcontractor?.personaName ?? "el subcontratista";
      const affected = joinWithAnd(
        latestProposal.affectedAssignments.map((assignmentId) => {
          const match = baseline.plan.find(
            (item) => item.assignmentId === assignmentId,
          );
          return match?.aliasId ?? assignmentId;
        }),
      );

      let status: InboxNotification["status"] = snapshot.control.agentPaused
        ? "blocked"
        : "open";
      let title = `Propuesta por aprobar: mover ${affected} al ${frontName}`;
      let summary = snapshot.control.agentPaused
        ? "El agente está en pausa. No puedes aprobar hasta que administración lo reanude."
        : `Para que la cuadrilla no pierda la jornada. Nada cambia hasta que apruebes y ${subName} confirme.`;
      let pending = true;
      let note: string | null =
        proposalRows.length > 1
          ? "Reemplaza la propuesta anterior tras tu corrección."
          : null;

      if (latestProposal.status === "espera_conformidad") {
        status = "awaiting";
        title = `Esperando a ${subName}`;
        summary = `Aprobaste mover ${affected} al ${frontName}. El plan no cambia hasta que ${subName} confirme.`;
        pending = false;
      } else if (latestProposal.status === "aplicada") {
        status = "applied";
        title = `Plan actualizado a la versión ${snapshot.planVersion}`;
        summary = `${affected} pasan al ${frontName}. Quedó registrado con tu aprobación y la de ${subName}.`;
        pending = false;
      } else if (latestProposal.status === "rechazada") {
        status = "rejected";
        title = "Propuesta rechazada";
        summary = "Quedó registrado con tu motivo. El plan no cambia.";
        pending = false;
        note = null;
      } else if (latestProposal.status === "invalidada") {
        status = "blocked";
        title = "Propuesta invalidada sin alternativa viable";
        summary =
          "La propuesta anterior quedó invalidada y no hay otro frente elegible disponible.";
        pending = false;
      }

      notifications.push({
        notificationId: `NOT-${latestProposal.proposalId}`,
        workId,
        workItemId: latestProposal.workItemId,
        kind: "proposal",
        status,
        title,
        summary,
        occurredAt: latestProposal.evidence.observedAt,
        actorName: "Leadway",
        pending,
        evidence: [
          { label: "Propuesta", value: `Mover ${affected} al ${frontName}` },
        ],
        note,
        action: "open_chat",
      });
    }

    if (evaluation.totalShortageQuantity > 0) {
      notifications.push({
        notificationId: `NOT-${workItemId}-SHORTAGE`,
        workId,
        workItemId,
        kind: "shortage",
        status: "short",
        title: `Faltan ${plural(evaluation.totalShortageQuantity, unit)} para ${workItemId}`,
        summary: `${shortAliases}, ${firstShort ? `${longDay(firstShort.date)} desde las ${firstShort.startTime}` : ""}. Stock físico: ${evaluation.physicalStockOnHand ?? "sin dato"}.`,
        occurredAt: evaluation.evaluatedAt,
        actorName: "Leadway",
        pending: latestProposal?.status === "propuesta",
        evidence: [
          {
            label: `Respuesta de ${supplier?.personaName ?? "proveedor"}`,
            value: commitment.original,
          },
          ...shortBlocks.map((item) => ({
            label: `Bloque ${item.aliasId ?? item.assignmentId}`,
            value: `${item.coveredByStock + item.coveredByProjection} de ${item.requiredQuantity} ${unit}s`,
          })),
        ],
        note: "La cuenta completa está en el chat.",
        action: "open_chat",
      });
    }
  } else {
    notifications.push({
      notificationId: `NOT-${workItemId}-UNCONFIRMED`,
      workId,
      workItemId,
      kind: "shortage",
      status: "at_risk",
      title: `${workItemId} sin despacho confirmado`,
      summary: `Pulsa «Revisar ahora» para consultar a ${supplier?.personaName ?? "el proveedor"} por la orden de compra.`,
      occurredAt: snapshot.simulatedNow,
      actorName: "Leadway",
      pending: false,
      evidence: [],
      note: null,
      action: "open_chat",
    });
  }

  return {
    contractVersion: "1.1",
    workId,
    agentPaused: snapshot.control.agentPaused,
    notifications,
  };
}
