import {
  canalProveedorDesdeEntorno,
  modeloConfigurado,
  transmitirAgenteConHerramientas,
} from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { after, connection, type NextRequest } from "next/server";
import {
  RESPUESTA_AGENTE_POR_DEFECTO,
  leerMensajeDelChat,
  prepararTurnoAgente,
  puedeHablarConElAgente,
  registrarRespuestaAgente,
} from "@/lib/chat/agent-turn";

export const maxDuration = 30;

/**
 * Respuesta progresiva del agente en `/chat` (add-live-multiuser-chat 5.1, POST /api/conversation/stream).
 * Mismo turno que `POST /api/conversation/messages`: sesión, pausa, mensaje del usuario y compuertas del
 * ejecutor. Transmite solo el texto y el nombre de cada herramienta (`data-paso`), nunca sus resultados.
 * La respuesta final se guarda en `AuditEventRecord` aunque el cliente se desconecte; la conversación se
 * vuelve a leer desde el servidor al terminar.
 */
export async function POST(request: NextRequest) {
  await connection();
  const leido = await leerMensajeDelChat(request);
  if (leido instanceof Response) return leido;
  if (!puedeHablarConElAgente(leido.actor.role)) {
    return Response.json({ ok: false, error: "Tu cargo no conversa con el agente." }, { status: 403 });
  }

  const turno = await prepararTurnoAgente(leido.actor, leido.text);
  if (turno instanceof Response) return turno;
  const { actorId, role, workId } = turno.actor;

  const corrida = await transmitirAgenteConHerramientas({
    db: prisma,
    modelo: turno.modelo,
    actor: { actorId, role, workId },
    mode: role === "site_manager" ? "terrain_correction" : "review",
    turnoChat: true,
    chatRequestId: /(?:insist|vuelv|volver|recontact|otra vez|de nuevo|nuevamente)/i.test(turno.text) && /(?:proveedor|contact|rosa|escrib|pregunt|consult)/i.test(turno.text) ? turno.userEventId : undefined,
    promptUsuario: turno.promptUsuario,
    modelId: modeloConfigurado(),
    canal: canalProveedorDesdeEntorno(),
  });
  if (!corrida.ok) {
    return Response.json({ ok: false, error: corrida.error }, { status: corrida.status });
  }

  const guardado = corrida.cierre.then(async (cierre) => {
    if (cierre.ok) {
      await registrarRespuestaAgente(turno, cierre.respuestaTexto || RESPUESTA_AGENTE_POR_DEFECTO, cierre.model);
    }
    return cierre;
  });
  after(() => guardado.then(() => undefined, (error) => console.error("[chat-stream] no se guardó la respuesta:", error instanceof Error ? error.message : "error")));

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      writer.write({ type: "start" });
      for await (const parte of corrida.partes) {
        if (parte.type === "text-start") writer.write({ type: "text-start", id: parte.id });
        else if (parte.type === "text-delta") writer.write({ type: "text-delta", id: parte.id, delta: parte.text });
        else if (parte.type === "text-end") writer.write({ type: "text-end", id: parte.id });
        else if (parte.type === "tool-call") writer.write({ type: "data-paso", data: { herramienta: parte.toolName } });
      }
      const cierre = await guardado;
      if (!cierre.ok) throw new Error(cierre.error);
      writer.write({ type: "finish" });
    },
    onError: (error) =>
      error instanceof Error && error.message.startsWith("El agente")
        ? error.message
        : "No pude completar la operación con el modelo de lenguaje. No cambió nada; vuelve a intentarlo.",
  });
  return createUIMessageStreamResponse({ stream });
}
