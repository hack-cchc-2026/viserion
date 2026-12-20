// Solicitud de conformidad al subcontratista dueño de la cuadrilla (add-live-multiuser-chat 3.2).
// Revisión de Oscar para Nico: antes `notificar_usuarios` elegía al primer subcontratista de la obra,
// que podía ser Diego. Ahora el destinatario es el dueño de la cuadrilla afectada (`findAffectedCrew`).
// La usan la herramienta y la ruta de decisiones al aprobar; es idempotente por `noticeId`.
import type { PrismaClient } from "@reagenda/db";
import type { AlternativeProposal, WorksiteSnapshot } from "@reagenda/db/contracts";
import { findAffectedCrew } from "@reagenda/engine";

export const idSolicitudConformidad = (workId: string, proposalId: string) => `AV-CONF-${workId}-${proposalId}`;

export type ResultadoSolicitud =
  | { ok: true; creada: boolean; noticeId: string; recipientId: string; recipientRole: string }
  | { ok: false; reason: string };

export async function solicitarConformidad(
  db: PrismaClient,
  obra: WorksiteSnapshot,
  propuesta: Pick<AlternativeProposal, "proposalId" | "workItemId" | "affectedAssignments" | "recommendedFrontId">,
): Promise<ResultadoSolicitud> {
  const cuadrilla = findAffectedCrew(obra, propuesta as AlternativeProposal);
  const sub = obra.actors.find((a) => a.actorId === cuadrilla?.ownerActorId && a.role === "subcontractor");
  if (!sub) return { ok: false, reason: "No se encontró al subcontratista dueño de la cuadrilla." };
  const noticeId = idSolicitudConformidad(obra.workId, propuesta.proposalId);
  const frente = obra.fronts.find((f) => f.frontId === propuesta.recommendedFrontId)?.name.toLowerCase() ?? "el frente propuesto";
  const body = `${sub.personaName}, terreno aprobó mover tu cuadrilla al ${frente}. Confirma si puedes tomarlo.`;
  try {
    await db.internalNotice.create({
      data: {
        noticeId,
        workId: obra.workId,
        workItemId: propuesta.workItemId,
        materialId: "PERFILES",
        kind: "solicitud_conformidad",
        revision: obra.revision,
        recipientId: sub.actorId,
        recipientRole: sub.role,
        body,
      },
    });
    return { ok: true, creada: true, noticeId, recipientId: sub.actorId, recipientRole: sub.role };
  } catch (error) {
    if ((error as { code?: unknown }).code !== "P2002") throw error;
    return { ok: true, creada: false, noticeId, recipientId: sub.actorId, recipientRole: sub.role };
  }
}
