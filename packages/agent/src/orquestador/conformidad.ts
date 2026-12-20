// Solicitud de conformidad al subcontratista dueño de la cuadrilla (add-live-multiuser-chat 3.2).
// Revisión de Oscar para Nico: antes `notificar_usuarios` elegía al primer subcontratista de la obra,
// que podía ser Diego. Ahora el destinatario es el dueño de la cuadrilla afectada (`findAffectedCrew`).
// La usan la herramienta y la ruta de decisiones al aprobar; es idempotente por `noticeId`.
import type { PrismaClient } from "@reagenda/db";
import type { AlternativeProposal, WorksiteSnapshot } from "@reagenda/db/contracts";
import { findAffectedCrews } from "@reagenda/engine";

export const idSolicitudConformidad = (workId: string, proposalId: string, actorId?: string) => `AV-CONF-${workId}-${proposalId}${actorId ? `-${actorId}` : ""}`;

export type ResultadoSolicitud =
  | { ok: true; creada: boolean; noticeId: string; recipientId: string; recipientRole: string; recipients: Array<{ actorId: string; role: string; noticeId: string; created: boolean }> }
  | { ok: false; reason: string };

export async function solicitarConformidad(
  db: PrismaClient,
  obra: WorksiteSnapshot,
  propuesta: Pick<AlternativeProposal, "proposalId" | "workItemId" | "affectedAssignments" | "recommendedFrontId" | "optionId" | "moves">,
): Promise<ResultadoSolicitud> {
  const cuadrillas = findAffectedCrews(obra, propuesta as AlternativeProposal);
  const subs = [...new Map(cuadrillas.flatMap((crew) => {
    const owner = obra.actors.find((actor) => actor.actorId === crew.ownerActorId && actor.role === "subcontractor");
    return owner ? [[owner.actorId, owner] as const] : [];
  })).values()];
  if (cuadrillas.length === 0 || subs.length === 0 || cuadrillas.some((crew) => !subs.some((sub) => sub.actorId === crew.ownerActorId))) {
    return { ok: false, reason: "No se encontró una empresa responsable para cada cuadrilla afectada." };
  }
  const frentes = [...new Set((propuesta as AlternativeProposal).moves?.map((move) => move.frontId) ?? [propuesta.recommendedFrontId])]
    .map((frontId) => obra.fronts.find((front) => front.frontId === frontId)?.name.toLowerCase() ?? frontId)
    .join(" y ");
  const frente = frentes || "el frente propuesto";
  let primera: ResultadoSolicitud | null = null;
  const recipients: Array<{ actorId: string; role: string; noticeId: string; created: boolean }> = [];
  for (const sub of subs) {
    const noticeId = idSolicitudConformidad(obra.workId, propuesta.proposalId, subs.length > 1 ? sub.actorId : undefined);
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
      recipients.push({ actorId: sub.actorId, role: sub.role, noticeId, created: true });
      primera ??= { ok: true, creada: true, noticeId, recipientId: sub.actorId, recipientRole: sub.role, recipients: [] };
    } catch (error) {
      if ((error as { code?: unknown }).code !== "P2002") throw error;
      recipients.push({ actorId: sub.actorId, role: sub.role, noticeId, created: false });
      primera ??= { ok: true, creada: false, noticeId, recipientId: sub.actorId, recipientRole: sub.role, recipients: [] };
    }
  }
  return { ...primera!, recipients };
}
