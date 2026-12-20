// Respuesta del proveedor por WhatsApp (add-live-multiuser-chat 2.1, design.md decisión 4).
// Procedimiento fijo: el texto de Rosa es entrada externa no confiable, así que no pasa por el bucle
// libre de herramientas. El modelo solo extrae tramos dentro de `interpretar_respuesta_proveedor`, la
// validación determinista decide y, si queda confirmado, se calcula y propone igual que «Revisar ahora».
// Reglas: RN9 (la consulta abierta es la de la revisión vigente), RN10 (ambiguo no se acepta;
// instrucciones ajenas se ignoran y registran) y RN18 (en pausa no se lee ni se responde).
import type { PrismaClient } from "@reagenda/db";
import type { WorksiteSnapshot } from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { entregarContactoPersistente, motivoLegible, type EnviarAProveedor } from "../canales/proveedor.ts";
import { ErrorModelo, modeloConfigurado, type ModeloLenguaje } from "../extraer.ts";
import { crearHerramientasAgente } from "../tools/catalogo.ts";
import { crearContextoAgente } from "../tools/contexto.ts";
import { partidaEnFoco, siguienteInstante } from "../tools/foco.ts";
import { leerHistorialContactos } from "./historial-contactos.ts";
import { sumarMinutos } from "./reloj.ts";
import { evaluarYProponer } from "./revisar.ts";
import { joinWithAnd, weekdayAndDay } from "./text.ts";

export type EstadoRespuestaProveedor =
  | "sin_obra"
  | "duplicado"
  | "pausa"
  | "sin_consulta"
  | "confirmado"
  | "por_aclarar"
  | "negativa"
  | "falla_modelo"
  | "sin_cambio";

export type ResultadoRespuestaProveedor = { estado: EstadoRespuestaProveedor; propuestas: number; respuestaEnviada: boolean };

export const idMensajeEntrante = (messageId: string) => `EVT-WA-IN-${messageId}`;
export const idRespuestaAProveedor = (messageId: string) => `EVT-WA-OUT-${messageId}`;

const contieneDestinatario = (actorId: string) => `"toActorId":"${actorId}"`;

/** Obra de la última consulta enviada a ese proveedor; si nunca se le consultó, la primera obra cargada. */
export async function obraDelProveedor(db: PrismaClient, actorId: string): Promise<string | null> {
  const ultima = await db.auditEventRecord.findFirst({
    where: { action: "consultar_proveedor", evidenceJson: { contains: contieneDestinatario(actorId) } },
    orderBy: { createdAt: "desc" },
    select: { workId: true },
  });
  if (ultima) return ultima.workId;
  return (await db.work.findFirst({ select: { workId: true } }))?.workId ?? null;
}

type ConsultaAbierta = { lineId: string; workItemId: string; orderId: string | null; revision: number; channelMessageId: string | null; contactEventId: string; requesterActorId: string | null; followUp: boolean };
type EvidenciaContacto = {
  toActorId?: string;
  lineId?: string;
  sourceRecordId?: string;
  channelMessageId?: string;
  outcome?: string;
  contactDetail?: { orderId?: string | null; requesterSource?: string; requesterActorId?: string | null };
};
const normalizarReferencia = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-CL");
const evidenciaContacto = (value: string): EvidenciaContacto => {
  try { return JSON.parse(value) as EvidenciaContacto; } catch { return {}; }
};

/** Solo considera consultas con envío confirmado y evidencia compatible con remitente y mensaje. */
export async function seleccionarConsultaProveedor(
  db: PrismaClient,
  obra: WorksiteSnapshot,
  actorId: string,
  mensaje: { texto: string; replyToMessageId?: string | null },
): Promise<ConsultaAbierta | null> {
  const [consultas, envios, aclaraciones] = await Promise.all([
    db.auditEventRecord.findMany({ where: { workId: obra.workId, category: "consulta", action: "consultar_proveedor" }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }] }),
    db.auditEventRecord.findMany({ where: { workId: obra.workId, action: "envio_whatsapp" }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }] }),
    db.auditEventRecord.findMany({ where: { workId: obra.workId, action: "respuesta_agente" }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }] }),
  ]);
  const enviosPorClave = new Map<string, EvidenciaContacto>();
  for (const envio of envios) {
    const evidencia = evidenciaContacto(envio.evidenceJson);
    if (evidencia.sourceRecordId) enviosPorClave.set(evidencia.sourceRecordId, evidencia);
  }
  const elegibles: Array<{ consulta: ConsultaAbierta; materialName: string }> = [];
  for (const fila of consultas) {
    const evidencia = evidenciaContacto(fila.evidenceJson);
    if (evidencia.toActorId !== actorId || !evidencia.sourceRecordId) continue;
    const envio = enviosPorClave.get(evidencia.sourceRecordId);
    if (envio?.outcome !== "enviado") continue;
    const lineId = evidencia.lineId ?? evidencia.sourceRecordId.split(":")[2];
    const linea = obra.purchaseOrderLines.find((item) => item.lineId === lineId);
    if (!lineId || !linea || linea.supplierId !== actorId) continue;
    elegibles.push({
      consulta: { lineId, workItemId: fila.workItemId, orderId: evidencia.contactDetail?.orderId ?? linea.orderId, revision: fila.revision, channelMessageId: envio.channelMessageId ?? null, contactEventId: fila.eventId, requesterActorId: evidencia.contactDetail?.requesterActorId ?? null, followUp: evidencia.sourceRecordId.includes(":seguimiento:") },
      materialName: obra.requirements.find((requirement) => requirement.materialId === linea.materialId)?.materialName ?? linea.materialId,
    });
  }
  if (elegibles.length === 0) return null;

  if (mensaje.replyToMessageId) {
    const aclaracion = aclaraciones.find((fila) => {
      const evidence = evidenciaContacto(fila.evidenceJson);
      return evidence.channelMessageId === mensaje.replyToMessageId && evidence.toActorId === actorId && evidence.outcome === "enviado";
    });
    const anterior = aclaracion ? await db.providerMessageRecord.findUnique({
      where: { messageId: evidenciaContacto(aclaracion.evidenceJson).sourceRecordId ?? "" },
      select: { contactEventId: true },
    }) : null;
    const cited = elegibles.filter(({ consulta }) => consulta.channelMessageId === mensaje.replyToMessageId || (anterior?.contactEventId && consulta.contactEventId === anterior.contactEventId));
    if (cited.length !== 1) return null;
    const orderRefs = [...normalizarReferencia(mensaje.texto).matchAll(/\boc[-\s]?(\d+)\b/g)].map((m) => `OC-${m[1]}`);
    if (orderRefs.length > 0 && orderRefs.some((orderId) => orderId !== cited[0]?.consulta.orderId)) return null;
    const materialRefs = elegibles.filter(({ materialName }) => normalizarReferencia(mensaje.texto).includes(normalizarReferencia(materialName)));
    if (materialRefs.length > 0 && !materialRefs.some(({ consulta }) => consulta.lineId === cited[0]?.consulta.lineId)) return null;
    return cited[0]?.consulta ?? null;
  }

  const normalized = normalizarReferencia(mensaje.texto);
  const lineRefs = elegibles.filter(({ consulta }) => normalized.includes(normalizarReferencia(consulta.lineId)));
  let candidates = lineRefs.length > 0 ? lineRefs : elegibles;
  const orderRefs = [...normalized.matchAll(/\boc[-\s]?(\d+)\b/g)].map((m) => `OC-${m[1]}`);
  if (orderRefs.length > 0) {
    const referenced = candidates.filter(({ consulta }) => orderRefs.includes(consulta.orderId ?? ""));
    if (referenced.length === 0) return null;
    candidates = referenced;
  }
  const materialRefs = elegibles.filter(({ materialName }) => normalized.includes(normalizarReferencia(materialName)));
  if (materialRefs.length > 0) {
    candidates = candidates.filter(({ consulta }) => materialRefs.some((ref) => ref.consulta.lineId === consulta.lineId));
    if (candidates.length === 0) return null;
  }
  return candidates.length === 1 || (candidates.length > 1 && candidates[0]?.consulta.followUp && candidates.every((candidate) => candidate.consulta.lineId === candidates[0]?.consulta.lineId && candidate.consulta.requesterActorId === candidates[0]?.consulta.requesterActorId))
    ? candidates[0]?.consulta ?? null
    : null;
}

async function obraDelMensajeCitado(db: PrismaClient, actorId: string, replyToMessageId: string): Promise<string | null> {
  const envios = await db.auditEventRecord.findMany({ where: { action: { in: ["envio_whatsapp", "respuesta_agente"] } }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }] });
  const matches = envios.filter((row) => {
    const evidence = evidenciaContacto(row.evidenceJson);
    return evidence.channelMessageId === replyToMessageId && evidence.toActorId === actorId && evidence.outcome === "enviado";
  });
  return matches.length === 1 ? matches[0]?.workId ?? null : null;
}

function evidencia(obra: Pick<WorksiteSnapshot, "workId" | "revision">, sourceRecordId: string, instante: string, extra: Record<string, unknown>) {
  return JSON.stringify({
    workId: obra.workId,
    revision: obra.revision,
    source: "kapso_whatsapp",
    sourceRecordId,
    observedAt: instante,
    receivedAt: instante,
    reportedBy: "agente",
    verificationStatus: "verificado",
    validUntil: null,
    ...extra,
  });
}

export async function procesarRespuestaProveedor({
  db,
  modelo,
  actorId,
  texto,
  messageId,
  enviar,
  workId,
  receivedAt,
  replyToMessageId,
}: {
  db: PrismaClient;
  /** null si el servidor no tiene modelo configurado: se trata como falla del modelo. */
  modelo: ModeloLenguaje | null;
  actorId: string;
  texto: string;
  messageId: string;
  enviar: EnviarAProveedor;
  workId?: string;
  receivedAt?: string;
  replyToMessageId?: string | null;
}): Promise<ResultadoRespuestaProveedor> {
  const sinEfecto = (estado: EstadoRespuestaProveedor): ResultadoRespuestaProveedor => ({ estado, propuestas: 0, respuestaEnviada: false });
  const recepcionExistente = await db.providerMessageRecord.findUnique({ where: { messageId }, select: { replyToMessageId: true, workId: true } });
  const referenciaCanal = replyToMessageId ?? recepcionExistente?.replyToMessageId ?? null;
  const idObra = workId ?? recepcionExistente?.workId ?? (referenciaCanal ? await obraDelMensajeCitado(db, actorId, referenciaCanal) : null) ?? (await obraDelProveedor(db, actorId));
  const obra = idObra ? await getCurrentWorksite(idObra, db) : null;
  if (!obra) return sinEfecto("sin_obra");
  try {
    await db.providerMessageRecord.create({
        data: { messageId, providerActorId: actorId, original: texto, receivedAt: receivedAt ?? new Date().toISOString(), replyToMessageId: referenciaCanal, status: "pendiente" },
    });
  } catch (error) {
    if ((error as { code?: unknown }).code !== "P2002") throw error;
  }
  if (await db.auditEventRecord.findUnique({ where: { eventId: idMensajeEntrante(messageId) }, select: { eventId: true } })) {
    await db.providerMessageRecord.updateMany({ where: { messageId, status: "pendiente" }, data: { status: "procesada" } });
    return sinEfecto("duplicado");
  }

  const persona = obra.actors.find((a) => a.actorId === actorId)?.personaName ?? "El proveedor";
  const abierta = await seleccionarConsultaProveedor(db, obra, actorId, { texto, replyToMessageId: referenciaCanal });
  await db.providerMessageRecord.updateMany({
    where: { messageId, status: "pendiente" },
    data: { workId: obra.workId, lineId: abierta?.lineId ?? null, contactEventId: abierta?.contactEventId ?? null, assignedAt: receivedAt ?? obra.simulatedNow },
  });
  const workItemId = abierta?.workItemId ?? (await partidaEnFoco(db, obra));
  const instante = await siguienteInstante(db, obra);

  // El mensaje se guarda tal cual: es lo que el chat interno muestra como mensaje de Rosa.
  try {
    await db.auditEventRecord.create({
      data: {
        eventId: idMensajeEntrante(messageId),
        workId: obra.workId,
        workItemId,
        proposalId: null,
        revision: obra.revision,
        category: "control",
        actorId,
        role: "supplier",
        action: "mensaje_usuario",
        summary: texto,
        reason: null,
        occurredAt: instante,
        evidenceJson: evidencia(obra, messageId, instante, { reportedBy: actorId, toActorId: "agente", channelMessageId: messageId, lineId: abierta?.lineId ?? null }),
        resultingPlanVersion: obra.planVersion,
      },
    });
  } catch (error) {
    if ((error as { code?: unknown }).code === "P2002") return sinEfecto("duplicado");
    throw error;
  }

  // Respuesta del agente a Rosa: se envía por WhatsApp y el chat interno la muestra con su resultado.
  const responder = async (textoARosa: string, resumenInterno: string, despuesDe: number): Promise<boolean> => {
    const occurredAt = sumarMinutos(instante, despuesDe);
    const actual = (await getCurrentWorksite(obra.workId, db)) ?? obra;
    const r = await entregarContactoPersistente(db, {
      obra: actual,
      eventId: idRespuestaAProveedor(messageId),
      workItemId,
      toActorId: actorId,
      texto: textoARosa,
      textoEvidencia: textoARosa,
      occurredAt,
      enviar,
      action: "respuesta_agente",
      category: "control",
      sourceRecordId: messageId,
      resumenEnviado: resumenInterno,
      resumenFallido: (resultado) => `${resumenInterno} No se pudo enviar por WhatsApp: ${motivoLegible(resultado)}.`,
    });
    return r.estado === "registrado" && r.resultado.ok;
  };

  if (obra.control.agentPaused) {
    // RN18: no se lee ni se responde. El mensaje queda guardado para la auditoría y el chat.
    await db.providerMessageRecord.updateMany({ where: { messageId }, data: { status: "pendiente" } });
    return sinEfecto("pausa");
  }
  await db.providerMessageRecord.updateMany({ where: { messageId, status: "pendiente" }, data: { status: "procesada" } });

  if (!abierta) {
    const historialEnviado = (await leerHistorialContactos(db, obra.workId, { recipientActorId: actorId }))
      .filter((contacto) => contacto.sendStatus === "enviado");
    const consultas = historialEnviado.filter((contacto) => contacto.requesterActorId);
    const solicitante = consultas[0]?.requesterActorId;
    if (consultas.length >= 2 && solicitante && consultas.every((contacto) => contacto.requesterActorId === solicitante) &&
      obra.actors.some((actor) => actor.actorId === solicitante && ["admin", "site_manager"].includes(actor.role))) {
      await db.auditEventRecord.update({
        where: { eventId: idMensajeEntrante(messageId) },
        data: { evidenceJson: evidencia(obra, messageId, instante, {
          reportedBy: actorId, toActorId: "agente", channelMessageId: messageId,
          unresolvedRecipientId: solicitante, unresolvedReason: "Falta identificar a cuál consulta corresponde la respuesta del proveedor.",
        }) },
      });
    }
    const respuestaEnviada = await responder(
      historialEnviado.length > 0
        ? "Gracias por responder. Tenemos consultas abiertas contigo, pero no puedo identificar a cuál corresponde tu mensaje. ¿Me indicas la OC o el material?"
        : "Hola, gracias por escribir. No tengo consultas pendientes contigo en este momento.",
      historialEnviado.length > 0
        ? `${persona} respondió sin una referencia suficiente para identificar la consulta; se le pidió la OC o el material. El mensaje original queda pendiente y no cambió nada.`
        : `${persona} escribió sin consultas pendientes; se lo indiqué por WhatsApp. No cambió nada.`,
      1,
    );
    return { estado: "sin_consulta", propuestas: 0, respuestaEnviada };
  }

  const entregarAlResponsable = async (motivo: string) => {
    const contacto = await db.auditEventRecord.findFirst({
      where: { workId: obra.workId, eventId: abierta.contactEventId }, select: { evidenceJson: true },
    });
    const detalle = contacto && evidenciaContacto(contacto.evidenceJson).contactDetail;
    if (detalle?.requesterSource !== "analisis_diario" || detalle.requesterActorId) return;
    const linea = obra.purchaseOrderLines.find((item) => item.lineId === abierta.lineId && item.supplierId === actorId);
    const responsable = obra.actors.find((actor) => actor.actorId === linea?.deadlineOwnerId &&
      ["admin", "site_manager", "procurement", "warehouse"].includes(actor.role));
    if (!responsable) return;
    await db.auditEventRecord.update({
      where: { eventId: idMensajeEntrante(messageId) },
      data: { evidenceJson: evidencia(obra, messageId, instante, {
        reportedBy: actorId, toActorId: "agente", channelMessageId: messageId, lineId: abierta.lineId,
        unresolvedRecipientId: responsable.actorId, unresolvedReason: motivo,
      }) },
    });
  };

  const fallaModelo = async (): Promise<ResultadoRespuestaProveedor> => {
    await entregarAlResponsable("No se pudo interpretar la respuesta del proveedor.");
    const respuestaEnviada = await responder(
      "No pude leer tu respuesta. ¿Me la puedes reenviar?",
      `No pude leer la respuesta de ${persona}. Le pedí por WhatsApp que la reenvíe; no cambió nada.`,
      1,
    );
    return { estado: "falla_modelo", propuestas: 0, respuestaEnviada };
  };
  if (!modelo) return fallaModelo();

  const ctx = crearContextoAgente({
    db,
    modelo,
    workId: obra.workId,
    actor: { actorId, role: "supplier" },
    mode: "review",
    modelId: modeloConfigurado(),
  });
  const { tools } = crearHerramientasAgente(ctx);
  let resultado: Awaited<ReturnType<NonNullable<typeof tools.interpretar_respuesta_proveedor.execute>>>;
  try {
    resultado = await tools.interpretar_respuesta_proveedor.execute!(
      { lineId: abierta.lineId, rawMessage: texto, messageId, receivedAt: instante },
      { toolCallId: `kapso-${messageId}`, messages: [] } as never,
    );
  } catch (error) {
    if (error instanceof ErrorModelo) return fallaModelo();
    throw error;
  }
  const r = resultado as { status: string; tranches?: Array<{ quantity: number; date: string; time?: string | null }>; clarificationReason?: string };
  const unidad = obra.purchaseOrderLines.find((l) => l.lineId === abierta.lineId)?.unit ?? "unidad";

  if (r.status === "confirmado") {
    const propuestas = await evaluarYProponer(db, obra.workId, abierta.lineId);
    const tramos = joinWithAnd((r.tranches ?? []).map((t) => `${t.quantity} ${unidad}s el ${weekdayAndDay(t.date)}${t.time ? ` a las ${t.time}` : ""}`));
    const respuestaEnviada = await responder(
      `Gracias, registré: ${tramos}.`,
      `Le confirmé a ${persona} por WhatsApp lo registrado: ${tramos}.`,
      2,
    );
    return { estado: "confirmado", propuestas, respuestaEnviada };
  }

  if (r.status === "negativa") return { estado: "negativa", propuestas: 0, respuestaEnviada: false };

  if (r.status === "por_aclarar") {
    const motivo = (r.clarificationReason ?? "La respuesta no es clara.").split(/(?<=\.)\s/)[0];
    await entregarAlResponsable(motivo);
    const respuestaEnviada = await responder(
      `Gracias. Para registrarlo necesito que me confirmes cuántas ${unidad}s llegan y qué día. ${motivo}`,
      `Le pedí a ${persona} por WhatsApp que confirme cantidad y fecha. Lo confirmado no cambia.`,
      2,
    );
    return { estado: "por_aclarar", propuestas: 0, respuestaEnviada };
  }

  // Duplicado, desfasado, conflicto o línea desconocida: la herramienta ya dejó la traza; no se responde.
  return sinEfecto("sin_cambio");
}
