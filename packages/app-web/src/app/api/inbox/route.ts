import { buildInbox } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { inboxSchema, type InboxNotification } from "@/lib/contracts/inbox.schemas";

const notificationKind = (kind: string): InboxNotification["kind"] => {
  if (kind === "sin_oc") return "order_missing";
  if (kind === "sin_aviso_recepcion") return "warehouse_notice_missing";
  if (kind === "aviso_recepcion_confirmado") return "warehouse_notice_received";
  if (kind === "recordatorio_parte_diario") return "daily_report_missing";
  return "shortage";
};

const titleFor = (kind: string, workItemId: string) => {
  if (kind === "sin_oc") return `${workItemId} no tiene orden de compra`;
  if (kind === "sin_aviso_recepcion") return `${workItemId} necesita aviso de recepción`;
  if (kind === "aviso_recepcion_confirmado") return `Aviso de recepción de ${workItemId}`;
  if (kind === "recordatorio_parte_diario") return `Falta el parte diario de ${workItemId}`;
  return `${workItemId} sin despacho confirmado`;
};

/** Bandeja por rol: evaluaciones y propuestas de S1/S4 más los avisos de S0. */
export const GET = async (request: NextRequest) => {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) {
    return Response.json(
      { ok: false, error: resolved.error },
      { status: resolved.status },
    );
  }

  const { actorId, workId } = resolved.actor;
  const [inbox, notices] = await Promise.all([
    buildInbox({ db: prisma, workId, viewerActorId: actorId }),
    prisma.internalNotice.findMany({
      where: { workId, recipientId: actorId, kind: { not: "solicitud_conformidad" } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  if (!inbox) {
    return Response.json(
      { ok: false, error: `La obra ${workId} aún no ha sido cargada.` },
      { status: 404 },
    );
  }

  const notifications: InboxNotification[] = notices.map((notice) => ({
    notificationId: notice.noticeId,
    workId,
    workItemId: notice.workItemId,
    kind: notificationKind(notice.kind),
    status:
      notice.kind === "aviso_recepcion_confirmado"
        ? "open"
        : notice.kind === "recordatorio_parte_diario"
          ? "unknown"
          : "at_risk",
    title: titleFor(notice.kind, notice.workItemId),
    summary: notice.body,
    occurredAt: notice.createdAt.toISOString(),
    actorName: "Leadway",
    pending: notice.kind === "sin_aviso_recepcion" || notice.kind === "recordatorio_parte_diario",
    evidence: [
      { label: "Partida", value: notice.workItemId },
      { label: "Material", value: notice.materialId },
    ],
    note: null,
    action: notice.kind === "recordatorio_parte_diario" ? "register_report" : "open_chat",
  }));

  const parsed = inboxSchema.safeParse({
    ...inbox,
    notifications: [...inbox.notifications, ...notifications],
  });
  if (!parsed.success) {
    console.error("GET /api/inbox fuera de contrato", parsed.error.issues);
    return Response.json(
      { ok: false, error: "La bandeja no tiene el formato esperado." },
      { status: 500 },
    );
  }
  return Response.json(parsed.data);
};
