import type { PrismaClient } from "@reagenda/db";

export type ContactAttempt = {
  contactId: string;
  workId: string;
  workItemId: string;
  recipientActorId: string | null;
  requesterActorId: string | null;
  requesterKnown: boolean;
  orderId: string | null;
  lineId: string | null;
  requestedAt: string;
  requestStatus: "registrada" | "desconocida";
  sendStatus: "desconocido" | "no_enviado" | "iniciado" | "enviado" | "fallido" | "incierto" | "bloqueado_pausa";
  sentAt: string | null;
};

const objectOf = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

/** Lee las consultas de una sola obra y adapta registros previos sin detalle como desconocidos. */
export const leerHistorialContactos = async (
  db: PrismaClient,
  workId: string,
  filter: { recipientActorId?: string; workItemId?: string; lineId?: string; orderId?: string } = {},
): Promise<ContactAttempt[]> => {
  const [rows, sends] = await Promise.all([db.auditEventRecord.findMany({
    where: { workId, category: "consulta", action: "consultar_proveedor" },
    orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }],
  }), db.auditEventRecord.findMany({
    where: { workId, action: { in: ["envio_whatsapp", "respuesta_agente"] } },
    orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }],
  })]);
  const envios = new Map<string, (typeof sends)[number]>();
  for (const send of sends) {
    const evidence = objectOf(JSON.parse(send.evidenceJson) as unknown);
    const sourceRecordId = typeof evidence?.sourceRecordId === "string" ? evidence.sourceRecordId : null;
    if (sourceRecordId && send.action === "envio_whatsapp") envios.set(`${send.workItemId}:${sourceRecordId}`, send);
  }
  return rows.map((row) => {
    const evidence = objectOf(JSON.parse(row.evidenceJson) as unknown);
    const rawDetail = objectOf(evidence?.contactDetail);
    const detail = rawDetail?.schemaVersion === 1 ? rawDetail : null;
    const requesterActorId = typeof detail?.requesterActorId === "string" ? detail.requesterActorId : null;
    return {
      contactId: typeof detail?.contactId === "string" ? detail.contactId : row.eventId,
      workId: row.workId,
      workItemId: row.workItemId,
      recipientActorId: typeof detail?.recipientActorId === "string"
        ? detail.recipientActorId
        : typeof evidence?.toActorId === "string" ? evidence.toActorId : null,
      requesterActorId,
      requesterKnown: requesterActorId !== null,
      orderId: typeof detail?.orderId === "string" ? detail.orderId : null,
      lineId: typeof detail?.lineId === "string"
        ? detail.lineId
        : typeof evidence?.lineId === "string" ? evidence.lineId : null,
      requestedAt: typeof detail?.requestedAt === "string" ? detail.requestedAt : row.occurredAt,
      requestStatus: detail ? ("registrada" as const) : ("desconocida" as const),
      sendStatus: (() => {
        const sourceRecordId = typeof evidence?.sourceRecordId === "string" ? evidence.sourceRecordId : null;
        const send = sourceRecordId ? envios.get(`${row.workItemId}:${sourceRecordId}`) : undefined;
        if (!send) return detail ? ("no_enviado" as const) : ("desconocido" as const);
        const sendEvidence = objectOf(JSON.parse(send.evidenceJson) as unknown);
        const outcome = sendEvidence?.outcome;
        return outcome === "iniciado" || outcome === "enviado" || outcome === "fallido" || outcome === "incierto" || outcome === "bloqueado_pausa"
          ? outcome as ContactAttempt["sendStatus"]
          : ("desconocido" as const);
      })(),
      sentAt: (() => {
        const sourceRecordId = typeof evidence?.sourceRecordId === "string" ? evidence.sourceRecordId : null;
        return sourceRecordId ? envios.get(`${row.workItemId}:${sourceRecordId}`)?.occurredAt ?? null : null;
      })(),
    };
  }).filter((attempt) =>
    (!filter.recipientActorId || attempt.recipientActorId === filter.recipientActorId) &&
    (!filter.workItemId || attempt.workItemId === filter.workItemId) &&
    (!filter.lineId || attempt.lineId === filter.lineId) &&
    (!filter.orderId || attempt.orderId === filter.orderId),
  );
};
