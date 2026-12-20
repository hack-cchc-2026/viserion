// Pruebas sin red del canal de Kapso (add-live-multiuser-chat, tarea 1.1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  KAPSO_API_BASE,
  configuracionKapso,
  enviarWhatsApp,
  leerMensajeEntrante,
  normalizarNumero,
  numeroDeProveedor,
  proveedorPorNumero,
  verificarFirmaKapso,
} from "./kapso.ts";

const env = { KAPSO_API_KEY: "clave-sintetica", KAPSO_PHONE_NUMBER_ID: "123456789012345", KAPSO_PROVEEDOR_ACT_PROV: "+56 9 1111 2222" };

function fetchFalso(status: number, cuerpo: unknown) {
  const llamadas: Array<{ url: string; init: RequestInit }> = [];
  const fn = (async (url: string | URL | Request, init?: RequestInit) => {
    llamadas.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  return { fn, llamadas };
}

test("envía el texto a la URL del número con X-API-Key y el cuerpo de WhatsApp", async () => {
  const f = fetchFalso(200, { messages: [{ id: "wamid.ABC" }] });
  const r = await enviarWhatsApp({ to: "+56 9 1111 2222", texto: "Hola Rosa", env, fetch: f.fn });
  assert.deepEqual(r, { ok: true, messageId: "wamid.ABC" });
  assert.equal(f.llamadas.length, 1);
  assert.equal(f.llamadas[0].url, `${KAPSO_API_BASE}/123456789012345/messages`);
  assert.equal(f.llamadas[0].init.method, "POST");
  assert.equal((f.llamadas[0].init.headers as Record<string, string>)["X-API-Key"], "clave-sintetica");
  assert.deepEqual(JSON.parse(String(f.llamadas[0].init.body)), {
    messaging_product: "whatsapp",
    to: "56911112222",
    type: "text",
    text: { body: "Hola Rosa" },
  });
});

test("sin configuración no llama a la red y devuelve canal_no_configurado", async () => {
  const f = fetchFalso(200, {});
  assert.equal(configuracionKapso({}), null);
  assert.deepEqual(await enviarWhatsApp({ to: "56911112222", texto: "x", env: {}, fetch: f.fn }), { ok: false, motivo: "canal_no_configurado" });
  assert.deepEqual(await enviarWhatsApp({ to: "12", texto: "x", env, fetch: f.fn }), { ok: false, motivo: "destino_invalido" });
  assert.equal(f.llamadas.length, 0);
});

test("un rechazo de Kapso o un error de red se devuelven sin lanzar y sin exponer la clave", async () => {
  const rechazo = await enviarWhatsApp({ to: "56911112222", texto: "x", env, fetch: fetchFalso(401, { error: { message: "Invalid API key" } }).fn });
  assert.equal(rechazo.ok, false);
  assert.ok(!rechazo.ok && rechazo.motivo === "rechazado" && rechazo.detalle === "HTTP 401: Invalid API key");
  const red = await enviarWhatsApp({ to: "56911112222", texto: "x", env, fetch: (async () => { throw new Error("ECONNRESET"); }) as typeof fetch });
  assert.ok(!red.ok && red.motivo === "red");
  assert.ok(!JSON.stringify([rechazo, red]).includes("clave-sintetica"));
});

test("firma: válida en hexadecimal (con o sin prefijo), inválida, ausente o sin secreto", () => {
  const cuerpo = JSON.stringify({ message: { id: "1" } });
  const firma = createHmac("sha256", "secreto").update(cuerpo).digest("hex");
  assert.equal(verificarFirmaKapso(cuerpo, firma, "secreto"), true);
  assert.equal(verificarFirmaKapso(cuerpo, `sha256=${firma.toUpperCase()}`, "secreto"), true);
  assert.equal(verificarFirmaKapso(`${cuerpo} `, firma, "secreto"), false, "el cuerpo debe ser el crudo, byte a byte");
  assert.equal(verificarFirmaKapso(cuerpo, firma, "otro"), false);
  assert.equal(verificarFirmaKapso(cuerpo, "abc", "secreto"), false);
  assert.equal(verificarFirmaKapso(cuerpo, null, "secreto"), false);
  assert.equal(verificarFirmaKapso(cuerpo, firma, ""), false);
});

test("lee mensajes de texto entrantes y omite otros tipos o datos incompletos", () => {
  const base = { message: { id: "wamid.1", from: "56911112222", type: "text", timestamp: "1734200000", text: { body: " 70 el 23 y 50 el 29 " } } };
  assert.deepEqual(leerMensajeEntrante(base), { messageId: "wamid.1", from: "56911112222", texto: " 70 el 23 y 50 el 29 ", timestamp: "1734200000", replyToMessageId: null });
  const citado = leerMensajeEntrante({ message: { ...base.message, context: { id: "wamid.OUT-1" } } });
  assert.equal(citado?.replyToMessageId, "wamid.OUT-1");
  const sinFrom = { message: { ...base.message, from: undefined }, conversation: { phone_number: "+56 9 1111 2222" } };
  assert.equal(leerMensajeEntrante(sinFrom)?.from, "56911112222");
  assert.equal(leerMensajeEntrante({ message: { ...base.message, type: "audio" } }), null);
  assert.equal(leerMensajeEntrante({ message: { ...base.message, text: { body: "" } } }), null);
  assert.equal(leerMensajeEntrante({ message: { ...base.message, text: { body: "  " } } })?.texto, "  ");
  assert.equal(leerMensajeEntrante(null), null);
});

test("identifica a Rosa solo por el número configurado, normalizado", () => {
  assert.equal(normalizarNumero("+56 9 1111-2222"), "56911112222");
  assert.equal(proveedorPorNumero("56911112222", env), "ACT-PROV");
  assert.equal(proveedorPorNumero("56900000000", env), null);
  assert.equal(proveedorPorNumero("56911112222", {}), null);
  assert.equal(numeroDeProveedor("ACT-PROV", env), "56911112222");
  assert.equal(numeroDeProveedor("ACT-OTRO", env), null);
});
