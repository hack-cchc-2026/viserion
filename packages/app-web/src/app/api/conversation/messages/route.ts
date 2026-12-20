import {
  canalProveedorDesdeEntorno,
  ejecutarAgenteConHerramientas,
  limpiarTextoPlano,
  modeloConfigurado,
} from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { connection, type NextRequest } from "next/server";
import { sendMessageResponseSchema } from "@/lib/contracts/conversation.schemas";
import { saveMessage } from "@/lib/chat/save-message";
import {
  RESPUESTA_AGENTE_POR_DEFECTO,
  leerMensajeDelChat,
  prepararTurnoAgente,
  puedeHablarConElAgente,
  registrarRespuestaAgente,
} from "@/lib/chat/agent-turn";

export const maxDuration = 30;

/**
 * Envío de mensaje al chat del agente (POST /api/conversation/messages).
 * Conecta el composer de `/chat` con el bucle agéntico acotado sobre el AI SDK de Vercel.
 * Los cargos que no hablan con el agente guardan un mensaje interno. La respuesta progresiva
 * usa `POST /api/conversation/stream` con el mismo turno (`lib/chat/agent-turn.ts`).
 */
export async function POST(request: NextRequest) {
  await connection();
  const leido = await leerMensajeDelChat(request);
  if (leido instanceof Response) return leido;

  if (!puedeHablarConElAgente(leido.actor.role)) {
    const saved = await saveMessage({ actor: leido.actor, text: leido.text });
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error }, { status: saved.status });
    }
    return Response.json(sendMessageResponseSchema.parse({ entry: saved.entry }));
  }

  const turno = await prepararTurnoAgente(leido.actor, leido.text);
  if (turno instanceof Response) return turno;
  const { actorId, role, workId } = turno.actor;

  const resultado = await ejecutarAgenteConHerramientas({
    db: prisma,
    modelo: turno.modelo,
    actor: { actorId, role, workId },
    mode: role === "site_manager" ? "terrain_correction" : "review",
    turnoChat: true,
    chatRequestId: /(?:insist|vuelv|volver|recontact|otra vez|de nuevo|nuevamente)/i.test(turno.text) && /(?:proveedor|contact|rosa|escrib|pregunt|consult)/i.test(turno.text) ? turno.userEventId : undefined,
    promptUsuario: turno.promptUsuario,
    modelId: modeloConfigurado(),
    // add-live-multiuser-chat 1.2: si el agente consulta al proveedor desde el chat, la consulta sale por WhatsApp.
    canal: canalProveedorDesdeEntorno(),
  });

  if (!resultado.ok) {
    return Response.json({ ok: false, error: resultado.error }, { status: resultado.status });
  }

  await registrarRespuestaAgente(
    turno,
    limpiarTextoPlano(resultado.respuestaTexto) || RESPUESTA_AGENTE_POR_DEFECTO,
    resultado.model,
  );

  return Response.json(
    sendMessageResponseSchema.parse({
      entry: {
        entryId: `ENT-${turno.userEventId}`,
        occurredAt: turno.userOccurredAt,
        kind: "message",
        authorId: actorId,
        text: turno.text,
      },
    }),
  );
}
