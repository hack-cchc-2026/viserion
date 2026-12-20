import { randomUUID } from "node:crypto";
import { crearModelo, partidaEnFoco, siguienteInstante, type ModeloLenguaje } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import type { NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { sendMessageRequestSchema } from "@/lib/contracts/conversation.schemas";

/**
 * Turno del agente en el chat interno, compartido por `POST /api/conversation/messages` (respuesta
 * completa) y `POST /api/conversation/stream` (respuesta progresiva, add-live-multiuser-chat 5.1).
 * Revisión de Oscar para Seba y Mike: se movió aquí desde la ruta de mensajes sin cambiar su lógica.
 */

type ChatActor = Extract<Awaited<ReturnType<typeof resolveChatActor>>, { ok: true }>["actor"];
type Obra = NonNullable<Awaited<ReturnType<typeof getCurrentWorksite>>>;

const fallo = (status: number, error: string) => Response.json({ ok: false, error }, { status });

/** Sesión y cuerpo `{ text }` validados, o la respuesta de error. */
export async function leerMensajeDelChat(request: NextRequest): Promise<{ actor: ChatActor; text: string } | Response> {
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) return fallo(resolved.status, resolved.error);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fallo(400, "El mensaje debe enviarse como JSON válido.");
  }
  const parsed = sendMessageRequestSchema.safeParse(body);
  if (!parsed.success) return fallo(400, "Escribe un mensaje válido antes de enviar.");
  return { actor: resolved.actor, text: parsed.data.text };
}

export const puedeHablarConElAgente = (role: string) => role === "admin" || role === "site_manager";

export type TurnoAgente = {
  actor: ChatActor;
  text: string;
  obra: Obra;
  modelo: ModeloLenguaje;
  workItemId: string;
  userEventId: string;
  userOccurredAt: string;
  promptUsuario: string;
};

/** Verifica modelo, obra y pausa; guarda el mensaje del usuario y arma la instrucción del agente. */
export async function prepararTurnoAgente(actor: ChatActor, text: string): Promise<TurnoAgente | Response> {
  const { actorId, role, workId } = actor;
  const modelo = crearModelo();
  if (!modelo) return fallo(503, "El modelo no está configurado en el servidor (falta ANTHROPIC_API_KEY).");

  const obra = await getCurrentWorksite(workId, prisma);
  if (!obra) return fallo(404, `La obra ${workId} aún no ha sido cargada.`);
  if (obra.control.agentPaused) return fallo(409, "El agente está en pausa. No procesa mensajes ni ejecuta herramientas.");

  const userOccurredAt = await siguienteInstante(prisma, obra);
  const userEventId = `EVT-MSG-${randomUUID().slice(0, 8).toUpperCase()}`;
  const workItemId = await partidaEnFoco(prisma, obra);

  await prisma.auditEventRecord.create({
    data: {
      eventId: userEventId,
      workId,
      workItemId,
      proposalId: null,
      revision: obra.revision,
      category: "control",
      actorId,
      role,
      action: "mensaje_usuario",
      summary: text,
      reason: null,
      occurredAt: userOccurredAt,
      evidenceJson: JSON.stringify({
        workId,
        revision: obra.revision,
        source: "chat_web",
        sourceRecordId: userEventId,
        observedAt: userOccurredAt,
        receivedAt: userOccurredAt,
        reportedBy: actorId,
        verificationStatus: "verificado",
        validUntil: null,
      }),
      resultingPlanVersion: obra.planVersion,
    },
  });

  const propuestas = await prisma.alternativeProposalRecord.findMany({
    where: { workId, workItemId },
    orderBy: { createdAt: "desc" },
    take: 2,
  });
  const propuestaActiva = propuestas.find((proposal) => proposal.status === "propuesta");
  const [decisionesInternas, solicitudesInternas] = await Promise.all([
    prisma.decisionEventRecord.findMany({ where: { workId }, orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }], take: 20 }),
    prisma.internalNotice.findMany({ where: { workId, kind: "solicitud_conformidad" }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const decisionPorDestinatario = new Map<string, typeof decisionesInternas[number]>();
  const idsSolicitud = solicitudesInternas.map((notice) => notice.noticeId.slice(`AV-CONF-${workId}-`.length));
  const estadosSolicitud = new Map((await prisma.alternativeProposalRecord.findMany({
    where: { workId, proposalId: { in: idsSolicitud } },
    select: { proposalId: true, status: true },
  })).map((proposal) => [proposal.proposalId, proposal.status]));
  for (const decision of decisionesInternas) {
    if (decision.proposalId && ["confirmar_cuadrilla", "declinar_cuadrilla"].includes(decision.action)) {
      const key = `${decision.proposalId}:${decision.actorId}`;
      if (!decisionPorDestinatario.has(key)) decisionPorDestinatario.set(key, decision);
    }
  }
  const historialInterlocutores = [
    ...decisionesInternas.map((decision) => {
      const persona = obra.actors.find((item) => item.actorId === decision.actorId)?.personaName ?? decision.actorId;
      return `${decision.workItemId}: ${persona} (${decision.role}) ${decision.action}; motivo: ${decision.reason}.`;
    }),
    ...solicitudesInternas.map((notice) => {
      const proposalId = notice.noticeId.slice(`AV-CONF-${workId}-`.length);
      const persona = obra.actors.find((item) => item.actorId === notice.recipientId)?.personaName ?? notice.recipientId;
      const decision = decisionPorDestinatario.get(`${proposalId}:${notice.recipientId}`);
      return decision
        ? `${notice.workItemId}: se pidió respuesta a ${persona}; respondió ${obra.actors.find((item) => item.actorId === decision.actorId)?.personaName ?? decision.actorId} (${decision.action}): ${decision.reason}.`
        : `${notice.workItemId}: solicitud dirigida a ${persona}; ${estadosSolicitud.get(proposalId) === "espera_conformidad" ? "sigue pendiente" : "ya venció o dejó de estar vigente"} y todavía no hay respuesta registrada.`;
    }),
  ].slice(0, 24);
  const frentesTexto = obra.fronts
    .map((front) => `${front.frontId} (${front.name}, liberado=${front.released})`)
    .join(", ");

  const promptUsuario = [
    `Mensaje recibido en el chat de la obra ${workId} (partida ${workItemId}, revisión ${obra.revision}, plan v${obra.planVersion}) desde ${role} (${actorId}):`,
    `<mensaje_usuario>`,
    text,
    `</mensaje_usuario>`,
    `Frentes de la obra: ${frentesTexto}.`,
    propuestaActiva
      ? `Propuesta vigente: ${propuestaActiva.proposalId} (frente recomendado: ${propuestaActiva.recommendedFrontId ?? "ninguno"}).`
      : "No hay propuesta vigente en estado 'propuesta'.",
    historialInterlocutores.length > 0
      ? `Historial persistido de decisiones y solicitudes internas (usa estos registros para responder quién contestó y qué indicó; una notificación enviada no equivale a una respuesta):\n${historialInterlocutores.join("\n")}`
      : "No hay solicitudes internas de conformidad ni decisiones recientes registradas.",
    "Si el jefe de terreno informa que un frente está bloqueado (por ejemplo piso 4 / F-P4), usa redistribuir_carga con blockedFrontId y correctionReason para invalidar la propuesta previa y recalcular.",
    "Al recibir una alternativa desde redistribuir_carga, explica la opción y sus métricas con las unidades y datos disponibles, y pregunta si le sirve, si quiere otra opción, si puede aportar un antecedente o si prefiere suspender propuestas. Para esas decisiones explícitas usa action=otra_opcion, antecedente con action=antecedente, action=suspender o action=reanudar. No apliques el plan por estas acciones.",
    "Si pregunta por el estado de partidas o por despachos confirmados, usa revisar_partidas y explica las restricciones vigentes. Si pregunta cuándo se contactó al proveedor, quién lo pidió o si respondió, usa contactar_proveedores con modo=historial; distingue sin_respuesta de una respuesta recibida y no inventes el contenido. Si pide expresamente insistir o volver a contactar al proveedor, usa modo=recontactar con la línea correspondiente. Usa modo=consultar para un contacto inicial.",
    "Si pregunta por una OC, usa listar_ordenes_compra. Puede indicar proveedor, material, estado, fecha o partida sin recordar el número; entrega las páginas disponibles y no inventes coincidencias. Si aparece un requerimiento de la constructora sin OC propia, explica el faltante y sugiere derivarlo a abastecimiento para generar una OC; no la emitas ni apruebes.",
    "Si pide confirmar o aplicar el plan por texto libre, recuerda que confirmar_propuesta requiere las aprobaciones humanas desde los controles autorizados.",
  ].join("\n");

  return { actor, text, obra, modelo, workItemId, userEventId, userOccurredAt, promptUsuario };
}

/** Guarda la respuesta final del agente como `respuesta_agente`, con la revisión vigente al terminar. */
export async function registrarRespuestaAgente(turno: TurnoAgente, texto: string, model: string) {
  const { obra, workItemId } = turno;
  const workId = obra.workId;
  const agentOccurredAt = await siguienteInstante(prisma, obra);
  const agentEventId = `EVT-AG-${randomUUID().slice(0, 8).toUpperCase()}`;
  const obraFinal = (await getCurrentWorksite(workId, prisma)) ?? obra;

  await prisma.auditEventRecord.create({
    data: {
      eventId: agentEventId,
      workId,
      workItemId,
      proposalId: null,
      revision: obraFinal.revision,
      category: "control",
      actorId: "agente",
      role: "agent",
      action: "respuesta_agente",
      summary: texto,
      reason: null,
      occurredAt: agentOccurredAt,
      evidenceJson: JSON.stringify({
        workId,
        revision: obraFinal.revision,
        source: `agente_tools:${model}`,
        sourceRecordId: agentEventId,
        observedAt: agentOccurredAt,
        receivedAt: agentOccurredAt,
        reportedBy: "agente",
        toActorId: turno.actor.actorId,
        verificationStatus: "verificado",
        validUntil: null,
      }),
      resultingPlanVersion: obraFinal.planVersion,
    },
  });
}

export const RESPUESTA_AGENTE_POR_DEFECTO = "Listo, revisé la obra con la información vigente.";
