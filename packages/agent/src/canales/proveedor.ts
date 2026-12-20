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
  const eventId = idEventoEnvio(clave);
  if (await db.auditEventRecord.findUnique({ where: { eventId }, select: { eventId: true } })) return null;
  const resultado = await enviar({ actorId: toActorId, texto });
  const persona = obra.actors.find((a) => a.actorId === toActorId)?.personaName ?? "el proveedor";
  const summary = resultado.ok
    ? `Se la envié a ${persona} por WhatsApp.`
    : `No pude enviar la consulta a ${persona} por WhatsApp: ${motivoLegible(resultado)}. Quedó registrada, pero ${persona} no la recibió.`;
  try {
    await db.auditEventRecord.create({
      data: {
        eventId,
        workId: obra.workId,
        workItemId,
        proposalId: null,
        revision: obra.revision,
        category: "consulta",
        actorId: "agente",
        role: "agent",
        action: "envio_whatsapp",
        summary,
        reason: resultado.ok ? null : `${resultado.motivo}${resultado.detalle ? `: ${resultado.detalle}` : ""}`,
        occurredAt,
        evidenceJson: JSON.stringify({
          workId: obra.workId,
          revision: obra.revision,
          source: "kapso_whatsapp",
          sourceRecordId: clave,
          observedAt: occurredAt,
          receivedAt: occurredAt,
          reportedBy: "agente",
          verificationStatus: "verificado",
          validUntil: null,
          toActorId,
          channelMessageId: resultado.ok ? resultado.messageId : null,
          outcome: resultado.ok ? "enviado" : "fallido",
        }),
        resultingPlanVersion: obra.planVersion,
      },
    });
  } catch (error) {
    if ((error as { code?: unknown }).code !== "P2002") throw error;
  }
  return resultado;
}
