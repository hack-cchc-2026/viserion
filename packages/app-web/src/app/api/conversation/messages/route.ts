import { randomUUID } from "node:crypto";
import {
  crearModelo,
  ejecutarAgenteConHerramientas,
  modeloConfigurado,
  partidaEnFoco,
  siguienteInstante,
} from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import {
  sendMessageRequestSchema,
  sendMessageResponseSchema,
} from "@/lib/contracts/conversation.schemas";

/**
 * Envío de mensaje al chat del agente (POST /api/conversation/messages).
 * Conecta el composer de `/chat` con el bucle agéntico acotado sobre el AI SDK de Vercel.
 */
export async function POST(request: NextRequest) {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) {
    return Response.json(
      { ok: false, error: resolved.error },
      { status: resolved.status },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "El mensaje debe enviarse como JSON válido." },
      { status: 400 },
    );
  }

  const parsedInput = sendMessageRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return Response.json(
      { ok: false, error: "Escribe un mensaje válido antes de enviar." },
      { status: 400 },
    );
  }

  const modelo = crearModelo();
  if (!modelo) {
    return Response.json(
      {
        ok: false,
        error:
          "El modelo no está configurado en el servidor (falta ANTHROPIC_API_KEY).",
      },
      { status: 503 },
    );
  }

  const { actorId, role, workId } = resolved.actor;
  const obra = await getCurrentWorksite(workId, prisma);
  if (!obra) {
    return Response.json(
      { ok: false, error: `La obra ${workId} aún no ha sido cargada.` },
      { status: 404 },
    );
  }
  if (obra.control.agentPaused) {
    return Response.json(
      {
        ok: false,
        error:
          "El agente está en pausa. No procesa mensajes ni ejecuta herramientas.",
      },
      { status: 409 },
    );
  }

  const text = parsedInput.data.text;
  // Revisión de Oscar para Nico: reloj simulado de la obra y partida en foco (P-TAB en el caso cero),
  // no la hora real ni `obra.workItems[0]` (que es P-CER).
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
  const propuestaActiva = propuestas.find((p) => p.status === "propuesta");
  const frentesTexto = obra.fronts
    .map((f) => `${f.frontId} (${f.name}, liberado=${f.released})`)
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
    "Si el jefe de terreno informa que un frente está bloqueado (por ejemplo piso 4 / F-P4), usa redistribuir_carga con blockedFrontId y correctionReason para invalidar la propuesta previa y recalcular.",
    "Si pide evaluar o revisar estado, usa evaluar_cuadrillas o contactar_proveedores según corresponda.",
    "Si pide confirmar o aplicar el plan por texto libre, recuerda que confirmar_propuesta requiere las aprobaciones humanas desde los controles autorizados.",
  ].join("\n");

  const resultado = await ejecutarAgenteConHerramientas({
    db: prisma,
    modelo,
    actor: { actorId, role, workId },
    mode: role === "site_manager" ? "terrain_correction" : "review",
    promptUsuario,
    modelId: modeloConfigurado(),
  });

  if (!resultado.ok) {
    return Response.json(
      { ok: false, error: resultado.error },
      { status: resultado.status },
    );
  }

  const toolsUsadas = resultado.traza.map(
    (t) => `${t.tool} (${t.blocked ? `bloqueada: ${t.outcome}` : t.outcome})`,
  );
  const resumenAgente = [
    resultado.respuestaTexto || "Procesé tu mensaje con las herramientas del agente.",
    toolsUsadas.length > 0 ? `Herramientas ejecutadas: ${toolsUsadas.join(" → ")}.` : null,
  ]
    .filter(Boolean)
    .join(" ");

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
      summary: resumenAgente,
      reason: null,
      occurredAt: agentOccurredAt,
      evidenceJson: JSON.stringify({
        workId,
        revision: obraFinal.revision,
        source: `agente_tools:${resultado.model}`,
        sourceRecordId: agentEventId,
        observedAt: agentOccurredAt,
        receivedAt: agentOccurredAt,
        reportedBy: "agente",
        verificationStatus: "verificado",
        validUntil: null,
      }),
      resultingPlanVersion: obraFinal.planVersion,
    },
  });

  const payload = sendMessageResponseSchema.parse({
    entry: {
      entryId: `ENT-${userEventId}`,
      occurredAt: userOccurredAt,
      kind: "message",
      authorId: actorId,
      text,
    },
  });

  return Response.json(payload);
}
