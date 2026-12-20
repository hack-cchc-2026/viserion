// Entrega de mensajes al proveedor por su canal externo (add-live-multiuser-chat, design.md decisiones 3 y 4b).
// El hecho de negocio (la consulta) ya quedó registrado; aquí solo se entrega y se deja la traza
// `envio_whatsapp`. El envío es inyectable para probar sin red.
import type { PrismaClient } from "@reagenda/db";
import type { WorksiteSnapshot } from "@reagenda/db/contracts";
import { configuracionKapso, enviarWhatsApp, numeroDeProveedor, type ResultadoEnvio } from "./kapso.ts";

export type EnviarAProveedor = (mensaje: { actorId: string; texto: string }) => Promise<ResultadoEnvio>;

/** Canal del proveedor en una revisión: con guion activo no se envía nada por WhatsApp. */
export type CanalProveedor = { respuestasGuionadas: boolean; enviar: EnviarAProveedor };

/** Envío real por Kapso al número configurado del proveedor. Sin configuración devuelve `canal_no_configurado`. */
export const enviarPorWhatsApp: EnviarAProveedor = async ({ actorId, texto }) => {
  const numero = numeroDeProveedor(actorId);
  if (!configuracionKapso() || !numero) return { ok: false, motivo: "canal_no_configurado" };
  return enviarWhatsApp({ to: numero, texto });
};

/** `LEADWAY_RESPUESTAS_GUIONADAS=true` activa el guion (pruebas y plan B de la demo). */
export function respuestasGuionadasDesdeEntorno(env: Record<string, string | undefined> = process.env): boolean {
  return env.LEADWAY_RESPUESTAS_GUIONADAS?.trim().toLowerCase() === "true";
}

export function canalProveedorDesdeEntorno(): CanalProveedor {
  return { respuestasGuionadas: respuestasGuionadasDesdeEntorno(), enviar: enviarPorWhatsApp };
}

const MOTIVOS: Record<string, string> = {
  canal_no_configurado: "el canal de WhatsApp no está configurado",
  destino_invalido: "su número no es válido",
  rechazado: "WhatsApp rechazó el envío",
  red: "no hubo conexión con WhatsApp",
};

export function motivoLegible(r: ResultadoEnvio): string {
  return r.ok ? "" : MOTIVOS[r.motivo] ?? r.motivo;
}

export const idEventoEnvio = (clave: string) => `EVT-WA-${clave}`;

export type ResultadoContactoPersistente =
  | { estado: "registrado"; resultado: ResultadoEnvio }
  | { estado: "duplicado" | "pausado" | "destinatario_invalido" | "incierto"; resultado?: ResultadoEnvio };

/** Reserva una acción antes de llamar al transporte y actualiza esa misma fila con el resultado. */
export async function entregarContactoPersistente(
  db: PrismaClient,
  args: {
    obra: Pick<WorksiteSnapshot, "workId" | "revision" | "planVersion" | "actors">;
    eventId: string;
    workItemId: string;
    toActorId: string;
    texto: string;
    occurredAt: string;
    enviar: EnviarAProveedor;
    action?: "envio_whatsapp" | "respuesta_agente";
    category?: string;
    sourceRecordId?: string;
    revision?: number;
    textoEvidencia?: string;
    resumenEnviado?: string;
    resumenFallido?: (resultado: ResultadoEnvio) => string;
  },
): Promise<ResultadoContactoPersistente> {
  const { obra, eventId, workItemId, toActorId, texto, occurredAt, enviar } = args;
  const action = args.action ?? "envio_whatsapp";
  const existente = await db.auditEventRecord.findUnique({ where: { eventId }, select: { eventId: true } });
  if (existente) return { estado: "duplicado" };
  const destinatario = obra.actors.find((a) => a.actorId === toActorId);
  if (!destinatario || destinatario.role !== "supplier") return { estado: "destinatario_invalido" };

  const trabajo = await db.work.findUnique({ where: { workId: obra.workId }, select: { agentPaused: true } });
  if (!trabajo || trabajo.agentPaused) return { estado: "pausado" };

  const persona = destinatario.personaName || "el proveedor";
  const evidenciaBase = {
    workId: obra.workId,
    revision: args.revision ?? obra.revision,
    source: "kapso_whatsapp",
    sourceRecordId: args.sourceRecordId ?? eventId,
    observedAt: occurredAt,
    receivedAt: occurredAt,
    reportedBy: "agente",
    verificationStatus: "verificado",
    validUntil: null,
    toActorId,
    requestedAt: occurredAt,
    outcome: "iniciado",
    channelMessageId: null,
    ...(args.textoEvidencia === undefined ? {} : { texto: args.textoEvidencia }),
  };
  try {
    await db.auditEventRecord.create({
      data: {
        eventId,
        workId: obra.workId,
        workItemId,
        proposalId: null,
        revision: args.revision ?? obra.revision,
        category: args.category ?? "consulta",
        actorId: "agente",
        role: "agent",
        action,
        summary: `Envío a ${persona} iniciado; resultado aún no confirmado.`,
        reason: null,
        occurredAt,
        evidenceJson: JSON.stringify(evidenciaBase),
        resultingPlanVersion: obra.planVersion,
      },
    });
  } catch (error) {
    if ((error as { code?: unknown }).code === "P2002") return { estado: "duplicado" };
    throw error;
  }

  const trabajoAntesDeLlamar = await db.work.findUnique({ where: { workId: obra.workId }, select: { agentPaused: true } });
  if (!trabajoAntesDeLlamar || trabajoAntesDeLlamar.agentPaused) {
    await db.auditEventRecord.update({
      where: { eventId },
      data: { summary: `Envío a ${persona} bloqueado por pausa antes de llamar al canal.`, evidenceJson: JSON.stringify({ ...evidenciaBase, outcome: "bloqueado_pausa" }) },
    });
    return { estado: "pausado" };
  }

  let resultado: ResultadoEnvio;
  try {
    resultado = await enviar({ actorId: toActorId, texto });
  } catch {
    await db.auditEventRecord.update({
      where: { eventId },
      data: { summary: `Se inició el envío a ${persona}, pero el resultado no pudo confirmarse.`, evidenceJson: JSON.stringify({ ...evidenciaBase, outcome: "incierto" }) },
    });
    return { estado: "incierto" };
  }

  const incierto = !resultado.ok && resultado.motivo === "red";
  const outcome = incierto ? "incierto" : resultado.ok ? "enviado" : "fallido";
  const summary = resultado.ok
    ? (args.resumenEnviado ?? `Se envió a ${persona} por WhatsApp.`)
    : incierto
      ? `Se inició el envío a ${persona}, pero WhatsApp no confirmó el resultado.`
      : (args.resumenFallido?.(resultado) ?? `No pude enviar a ${persona} por WhatsApp: ${motivoLegible(resultado)}.`);
  await db.auditEventRecord.update({
    where: { eventId },
    data: {
      summary,
      reason: resultado.ok || incierto ? null : `${resultado.motivo}${resultado.detalle ? `: ${resultado.detalle}` : ""}`,
      evidenceJson: JSON.stringify({ ...evidenciaBase, channelMessageId: resultado.ok ? resultado.messageId : null, outcome }),
    },
  });
  return incierto ? { estado: "incierto", resultado } : { estado: "registrado", resultado };
}

/**
 * Entrega por WhatsApp el texto de una consulta recién registrada y guarda `envio_whatsapp`.
 * Idempotente por la clave de la consulta: si ya existe el evento de envío, no se vuelve a enviar.
 */
export async function entregarConsulta(
  db: PrismaClient,
  {
    obra,
    clave,
    workItemId,
    toActorId,
    texto,
    occurredAt,
    enviar,
  }: {
    obra: Pick<WorksiteSnapshot, "workId" | "revision" | "planVersion" | "actors">;
    clave: string;
    workItemId: string;
    toActorId: string;
    texto: string;
    occurredAt: string;
    enviar: EnviarAProveedor;
  },
): Promise<ResultadoEnvio | null> {
  const persona = obra.actors.find((a) => a.actorId === toActorId)?.personaName ?? "el proveedor";
  const resultado = await entregarContactoPersistente(db, {
    obra,
    eventId: idEventoEnvio(clave),
    workItemId,
    toActorId,
    texto,
    occurredAt,
    enviar,
    sourceRecordId: clave,
    resumenEnviado: `Se la envié a ${persona} por WhatsApp.`,
    resumenFallido: (r) => `No pude enviar la consulta a ${persona} por WhatsApp: ${motivoLegible(r)}. Quedó registrada, pero ${persona} no la recibió.`,
  });
  return resultado.estado === "registrado" || resultado.estado === "incierto" ? resultado.resultado ?? null : null;
}
