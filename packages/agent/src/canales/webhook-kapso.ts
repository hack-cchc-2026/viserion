// Núcleo del webhook de Kapso (add-live-multiuser-chat 2.2, design.md decisión 4). La ruta de Next
// solo lee el cuerpo crudo y los encabezados y llama aquí, para probar sin servidor ni red.
// Responde rápido: la interpretación con el modelo se devuelve como `tarea`, que la ruta ejecuta
// después de responder (límite de 10 s de Kapso).
import type { PrismaClient } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { partidaPendiente } from "../tools/foco.ts";
import { idMensajeEntrante } from "../orquestador/respuesta-proveedor.ts";
import { eventoDeEntrega, leerMensajesEntrantes, normalizarNumero, proveedorPorNumero, verificarFirmaKapso } from "./kapso.ts";

export const EVENTO_MENSAJE_RECIBIDO = "whatsapp.message.received";
export const idMensajeNoAsignado = (messageId: string) => `EVT-WA-NA-${messageId}`;

export type MensajeDeProveedor = { actorId: string; texto: string; messageId: string; receivedAt: string; replyToMessageId: string | null };

/** Guarda una recepción firmada antes de delegar interpretación o asociación. */
export async function registrarRecepcionProveedor(
  db: PrismaClient,
  mensaje: { messageId: string; actorId: string; texto: string; receivedAt: string; replyToMessageId?: string | null },
): Promise<boolean> {
  try {
    await db.providerMessageRecord.create({
      data: {
        messageId: mensaje.messageId,
        providerActorId: mensaje.actorId,
        original: mensaje.texto,
        receivedAt: mensaje.receivedAt,
        replyToMessageId: mensaje.replyToMessageId ?? null,
        status: "pendiente",
      },
    });
    return true;
  } catch (error) {
    if ((error as { code?: unknown }).code === "P2002") return false;
    throw error;
  }
}

/** Asocia una recepción pendiente a un caso ya autorizado, sin cambiar su texto original. */
export async function asignarRecepcionPendiente(
  db: PrismaClient,
  messageId: string,
  workId: string,
  lineId: string | null = null,
): Promise<boolean> {
  const result = await db.providerMessageRecord.updateMany({
    where: { messageId, status: "pendiente" },
    data: { workId, lineId, assignedAt: new Date().toISOString() },
  });
  return result.count === 1;
}

export type RespuestaWebhook = {
  status: 200 | 400 | 401;
  cuerpo: { ok: boolean; resultado: string };
  tarea?: () => Promise<unknown>;
};

export async function atenderWebhookKapso({
  db,
  cuerpoCrudo,
  firma,
  evento,
  secreto,
  env = process.env,
  procesar,
}: {
  db: PrismaClient;
  cuerpoCrudo: string;
  firma: string | null;
  evento: string | null;
  secreto: string | undefined;
  env?: Record<string, string | undefined>;
  procesar: (mensaje: MensajeDeProveedor) => Promise<unknown>;
}): Promise<RespuestaWebhook> {
  if (!verificarFirmaKapso(cuerpoCrudo, firma, secreto)) {
    return { status: 401, cuerpo: { ok: false, resultado: "firma_invalida" } };
  }
  let payload: unknown;
  try {
    payload = JSON.parse(cuerpoCrudo);
  } catch {
    return { status: 400, cuerpo: { ok: false, resultado: "cuerpo_invalido" } };
  }
  if (eventoDeEntrega(evento, payload) !== EVENTO_MENSAJE_RECIBIDO) {
    return { status: 200, cuerpo: { ok: true, resultado: "evento_ignorado" } };
  }
  const mensajes = leerMensajesEntrantes(payload);
  if (mensajes.length === 0) return { status: 200, cuerpo: { ok: true, resultado: "mensaje_ignorado" } };

  const pendientes: MensajeDeProveedor[] = [];
  const resultados: string[] = [];
  for (const mensaje of mensajes) {
    const guardado = await db.providerMessageRecord.findUnique({ where: { messageId: mensaje.messageId }, select: { messageId: true, providerActorId: true, status: true } });
    const ya = await db.auditEventRecord.findFirst({
        where: { eventId: { in: [idMensajeEntrante(mensaje.messageId), idMensajeNoAsignado(mensaje.messageId)] } },
        select: { eventId: true },
      });
    if (ya || (guardado && guardado.status !== "pendiente") || pendientes.some((p) => p.messageId === mensaje.messageId)) {
      resultados.push("duplicado");
      continue;
    }
    const actorId = proveedorPorNumero(mensaje.from, env);
    if (!actorId) {
      await registrarNoAsignado(db, mensaje.messageId, mensaje.from);
      resultados.push("mensaje_no_asignado");
      continue;
    }
    if (guardado) {
      if (guardado.providerActorId !== actorId) { resultados.push("duplicado"); continue; }
      const epoch = Number(mensaje.timestamp);
      pendientes.push({ actorId, texto: mensaje.texto, messageId: mensaje.messageId, receivedAt: Number.isFinite(epoch) && epoch > 0 ? new Date(epoch * 1000).toISOString() : new Date().toISOString(), replyToMessageId: mensaje.replyToMessageId });
      resultados.push("recibido");
      continue;
    }
    const epoch = Number(mensaje.timestamp);
    const receivedAt = Number.isFinite(epoch) && epoch > 0 ? new Date(epoch * 1000).toISOString() : new Date().toISOString();
    const registrada = await registrarRecepcionProveedor(db, { actorId, texto: mensaje.texto, messageId: mensaje.messageId, receivedAt, replyToMessageId: mensaje.replyToMessageId });
    if (!registrada) {
      resultados.push("duplicado");
      continue;
    }
    pendientes.push({ actorId, texto: mensaje.texto, messageId: mensaje.messageId, receivedAt, replyToMessageId: mensaje.replyToMessageId });
    resultados.push("recibido");
  }
  const resultado = resultados.includes("recibido") ? "recibido" : resultados[0];
  if (pendientes.length === 0) return { status: 200, cuerpo: { ok: true, resultado } };
  return {
    status: 200,
    cuerpo: { ok: true, resultado },
    // En orden: dos mensajes seguidos de Rosa no deben competir por la misma consulta.
    tarea: async () => {
      for (const mensaje of pendientes) await procesar(mensaje);
    },
  };
}

/** Solo para la auditoría: no llama al modelo ni responde. No guarda el número completo. */
async function registrarNoAsignado(db: PrismaClient, messageId: string, numero: string) {
  const primera = await db.work.findFirst({ select: { workId: true } });
  const obra = primera ? await getCurrentWorksite(primera.workId, db) : null;
  if (!obra) return;
  const final = normalizarNumero(numero).slice(-3);
  try {
    await db.auditEventRecord.create({
      data: {
        eventId: idMensajeNoAsignado(messageId),
        workId: obra.workId,
        workItemId: partidaPendiente(obra),
        proposalId: null,
        revision: obra.revision,
        category: "control",
        actorId: "agente",
        role: "agent",
        action: "mensaje_no_asignado",
        summary: `Llegó un mensaje de WhatsApp de un número no configurado (termina en ${final}). No se procesó ni se respondió.`,
        reason: "Número sin proveedor configurado.",
        occurredAt: obra.simulatedNow,
        evidenceJson: JSON.stringify({
          workId: obra.workId,
          revision: obra.revision,
          source: "kapso_whatsapp",
          sourceRecordId: messageId,
          observedAt: obra.simulatedNow,
          receivedAt: obra.simulatedNow,
          reportedBy: "agente",
          verificationStatus: "pendiente",
          validUntil: null,
        }),
        resultingPlanVersion: obra.planVersion,
      },
    });
  } catch (error) {
    if ((error as { code?: unknown }).code !== "P2002") throw error;
  }
}
