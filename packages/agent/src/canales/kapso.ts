// Canal de WhatsApp mediante Kapso (add-live-multiuser-chat, tarea 1.1, design.md decisión 2).
// Se llama con `fetch` para no agregar dependencias. Nunca registra ni devuelve la clave ni el número completo.
// Documentación: https://docs.kapso.ai/docs/whatsapp/send-messages/text.md
//                https://docs.kapso.ai/docs/platform/webhooks/overview.md (firma y eventos)
import { createHmac, timingSafeEqual } from "node:crypto";

export const KAPSO_API_BASE = "https://api.kapso.ai/meta/whatsapp/v24.0";

type Entorno = Record<string, string | undefined>;

export type ConfiguracionKapso = { apiKey: string; phoneNumberId: string };

export type ResultadoEnvio =
  | { ok: true; messageId: string | null }
  | { ok: false; motivo: "canal_no_configurado" | "destino_invalido" | "rechazado" | "red"; detalle?: string };

export type MensajeEntrante = { messageId: string; from: string; texto: string; timestamp: string | null };

/** Configuración de envío desde el entorno, o null si falta algo. */
export function configuracionKapso(env: Entorno = process.env): ConfiguracionKapso | null {
  const apiKey = env.KAPSO_API_KEY?.trim();
  const phoneNumberId = env.KAPSO_PHONE_NUMBER_ID?.trim();
  return apiKey && phoneNumberId ? { apiKey, phoneNumberId } : null;
}

/** Deja solo dígitos: "+56 9 1234-5678" → "56912345678". */
export function normalizarNumero(numero: string | null | undefined): string {
  return (numero ?? "").replace(/\D/g, "");
}

/** Envía un texto por WhatsApp. No lanza errores: devuelve el motivo del fallo. */
export async function enviarWhatsApp({
  to,
  texto,
  env = process.env,
  fetch: fetchImpl = globalThis.fetch,
}: {
  to: string;
  texto: string;
  env?: Entorno;
  fetch?: typeof globalThis.fetch;
}): Promise<ResultadoEnvio> {
  const config = configuracionKapso(env);
  if (!config) return { ok: false, motivo: "canal_no_configurado" };
  const destino = normalizarNumero(to);
  if (destino.length < 8) return { ok: false, motivo: "destino_invalido" };

  let respuesta: Response;
  try {
    respuesta = await fetchImpl(`${KAPSO_API_BASE}/${encodeURIComponent(config.phoneNumberId)}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": config.apiKey },
      body: JSON.stringify({ messaging_product: "whatsapp", to: destino, type: "text", text: { body: texto } }),
    });
  } catch (error) {
    return { ok: false, motivo: "red", detalle: error instanceof Error ? error.message : String(error) };
  }

  const cuerpo: unknown = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    return { ok: false, motivo: "rechazado", detalle: `HTTP ${respuesta.status}${mensajeError(cuerpo)}` };
  }
  return { ok: true, messageId: idMensaje(cuerpo) };
}

function idMensaje(cuerpo: unknown): string | null {
  const mensajes = (cuerpo as { messages?: Array<{ id?: unknown }> } | null)?.messages;
  const id = Array.isArray(mensajes) ? mensajes[0]?.id : undefined;
  return typeof id === "string" ? id : null;
}

function mensajeError(cuerpo: unknown): string {
  const error = (cuerpo as { error?: { message?: unknown } | string } | null)?.error;
  const texto = typeof error === "string" ? error : typeof error?.message === "string" ? error.message : "";
  return texto ? `: ${texto.slice(0, 200)}` : "";
}

/** Verifica `X-Webhook-Signature`: HMAC-SHA256 en hexadecimal del cuerpo crudo, comparado en tiempo constante. */
export function verificarFirmaKapso(cuerpoCrudo: string, firma: string | null | undefined, secreto: string | null | undefined): boolean {
  if (!firma || !secreto) return false;
  const recibida = firma.trim().replace(/^sha256=/i, "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(recibida)) return false;
  const esperada = createHmac("sha256", secreto).update(cuerpoCrudo, "utf8").digest("hex");
  return timingSafeEqual(Buffer.from(recibida, "hex"), Buffer.from(esperada, "hex"));
}

/** Extrae un mensaje de texto del evento `whatsapp.message.received`; otros tipos o datos incompletos devuelven null. */
export function leerMensajeEntrante(payload: unknown): MensajeEntrante | null {
  const datos = payload as {
    message?: { id?: unknown; from?: unknown; type?: unknown; timestamp?: unknown; text?: { body?: unknown } };
    conversation?: { phone_number?: unknown };
  } | null;
  const mensaje = datos?.message;
  if (!mensaje || mensaje.type !== "text") return null;
  const texto = typeof mensaje.text?.body === "string" ? mensaje.text.body.trim() : "";
  const from = normalizarNumero(
    typeof mensaje.from === "string" ? mensaje.from
      : typeof datos?.conversation?.phone_number === "string" ? datos.conversation.phone_number
        : "",
  );
  if (typeof mensaje.id !== "string" || !texto || !from) return null;
  const timestamp = typeof mensaje.timestamp === "string" || typeof mensaje.timestamp === "number" ? String(mensaje.timestamp) : null;
  return { messageId: mensaje.id, from, texto, timestamp };
}

/** Actor del proveedor según el número de origen. Caso cero: solo Rosa (`ACT-PROV`). */
export function proveedorPorNumero(numero: string | null | undefined, env: Entorno = process.env): string | null {
  const configurado = normalizarNumero(env.KAPSO_PROVEEDOR_ACT_PROV);
  const recibido = normalizarNumero(numero);
  return configurado && recibido && configurado === recibido ? "ACT-PROV" : null;
}

/** Número de WhatsApp configurado para un proveedor, o null. */
export function numeroDeProveedor(actorId: string, env: Entorno = process.env): string | null {
  if (actorId !== "ACT-PROV") return null;
  return normalizarNumero(env.KAPSO_PROVEEDOR_ACT_PROV) || null;
}
