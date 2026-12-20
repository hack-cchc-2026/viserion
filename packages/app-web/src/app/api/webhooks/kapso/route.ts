import { atenderWebhookKapso, crearModelo, enviarPorWhatsApp, procesarRespuestaProveedor } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { after, connection, type NextRequest } from "next/server";

export const maxDuration = 30;

/**
 * Mensajes entrantes de WhatsApp vía Kapso (add-live-multiuser-chat 2.2). Ruta pública pero firmada:
 * sin `X-Webhook-Signature` válida responde 401 sin registrar nada. Responde de inmediato y la
 * interpretación de la respuesta del proveedor corre después (`after`), por el límite de 10 s de Kapso.
 */
export async function POST(request: NextRequest) {
  await connection();
  const cuerpoCrudo = await request.text();
  const resultado = await atenderWebhookKapso({
    db: prisma,
    cuerpoCrudo,
    firma: request.headers.get("x-webhook-signature"),
    evento: request.headers.get("x-webhook-event"),
    secreto: process.env.KAPSO_WEBHOOK_SECRET,
    procesar: (mensaje) =>
      procesarRespuestaProveedor({ db: prisma, modelo: crearModelo(), enviar: enviarPorWhatsApp, ...mensaje }),
  });
  if (resultado.tarea) after(resultado.tarea);
  return Response.json(resultado.cuerpo, { status: resultado.status });
}
