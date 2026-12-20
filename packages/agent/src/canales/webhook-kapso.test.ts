// Webhook de Kapso (add-live-multiuser-chat 2.2) contra SQLite temporal, sin red ni modelo.
// Escenarios de supplier-messaging: «Firma inválida», «Aviso repetido», «Número desconocido» y
// evento distinto de whatsapp.message.received.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { temporaryWorksite } from "../orquestador/test-support.ts";
import { resetWorksite } from "@reagenda/db/s0";
import { procesarRespuestaProveedor } from "../orquestador/respuesta-proveedor.ts";
import { revisarObra } from "../orquestador/revisar.ts";
import { carla, recordedModel } from "../orquestador/test-support.ts";
import { modeloFalso } from "../modelo-falso.ts";
import { asignarRecepcionPendiente, atenderWebhookKapso, registrarRecepcionProveedor, type MensajeDeProveedor } from "./webhook-kapso.ts";

const SECRETO = "secreto-sintetico";
const env = { KAPSO_PROVEEDOR_ACT_PROV: "56911112222" };
const cuerpo = (from: string, id = "wamid.IN-1", texto = "70 el 23 y 50 el 29", replyToMessageId?: string) =>
  JSON.stringify({ message: { id, from, type: "text", timestamp: "1734200000", text: { body: texto }, ...(replyToMessageId ? { context: { id: replyToMessageId } } : {}) }, phone_number_id: "123" });
const firmar = (c: string) => createHmac("sha256", SECRETO).update(c).digest("hex");

function llamar(db: Awaited<ReturnType<typeof temporaryWorksite>>, c: string, opciones: { firma?: string | null; evento?: string | null } = {}) {
  const procesados: MensajeDeProveedor[] = [];
  const respuesta = atenderWebhookKapso({
    db,
    cuerpoCrudo: c,
    firma: opciones.firma === undefined ? firmar(c) : opciones.firma,
    evento: "evento" in opciones ? (opciones.evento ?? null) : "whatsapp.message.received",
    secreto: SECRETO,
    env,
    procesar: async (m) => {
      procesados.push(m);
      // Simula lo que hace procesarRespuestaProveedor: registra el mensaje con su id.
      await db.auditEventRecord.create({
        data: {
          eventId: `EVT-WA-IN-${m.messageId}`, workId: "OBRA-CASO-CERO", workItemId: "P-TAB", proposalId: null, revision: 1,
          category: "control", actorId: m.actorId, role: "supplier", action: "mensaje_usuario", summary: m.texto, reason: null,
          occurredAt: "2026-12-20T09:00:00-03:00", evidenceJson: "{}", resultingPlanVersion: 1,
        },
      });
    },
  });
  return { respuesta, procesados };
}

test("firma inválida o ausente: 401 y nada registrado ni procesado", async (t) => {
  const db = await temporaryWorksite(t);
  const antes = await db.auditEventRecord.count();
  for (const firma of [null, "0".repeat(64), "no-hex"]) {
    const { respuesta, procesados } = llamar(db, cuerpo("56911112222"), { firma });
    const r = await respuesta;
    assert.equal(r.status, 401);
    assert.equal(r.tarea, undefined);
    assert.equal(procesados.length, 0);
  }
  assert.equal(await db.auditEventRecord.count(), antes);
});

test("evento distinto de whatsapp.message.received: 200 sin efectos", async (t) => {
  const db = await temporaryWorksite(t);
  const antes = await db.auditEventRecord.count();
  const r = await llamar(db, cuerpo("56911112222"), { evento: "whatsapp.message.delivered" }).respuesta;
  assert.deepEqual([r.status, r.cuerpo.resultado, r.tarea], [200, "evento_ignorado", undefined]);
  assert.equal(await db.auditEventRecord.count(), antes);
});

test("mensaje de Rosa: responde 200 y lo procesa después; el aviso repetido se procesa una sola vez", async (t) => {
  const db = await temporaryWorksite(t);
  const primera = llamar(db, cuerpo("+56 9 1111 2222"));
  const r1 = await primera.respuesta;
  assert.deepEqual([r1.status, r1.cuerpo.resultado], [200, "recibido"]);
  await r1.tarea!();
  assert.deepEqual(primera.procesados.map(({ actorId, texto, messageId }) => ({ actorId, texto, messageId })), [{ actorId: "ACT-PROV", texto: "70 el 23 y 50 el 29", messageId: "wamid.IN-1" }]);

  const segunda = llamar(db, cuerpo("56911112222"));
  const r2 = await segunda.respuesta;
  assert.deepEqual([r2.status, r2.cuerpo.resultado, r2.tarea], [200, "duplicado", undefined]);
  assert.equal(segunda.procesados.length, 0);
});

test("Kapso v2 completo: identifica a Rosa sin cita ni message.from y vincula la consulta", async (t) => {
  const db = await temporaryWorksite(t);
  await revisarObra({ db, modelo: recordedModel(), actor: carla, enviar: async () => ({ ok: true, messageId: "wamid.CONSULTA" }) });
  const payload = JSON.stringify({ type: "whatsapp.message.received", message: { id: "wamid.RESPUESTA", type: "text", timestamp: "1734200000", text: { body: "Confirmo 120 planchas mañana" } }, conversation: { phone_number: "+56 9 1111 2222" }, phone_number_id: "123" });
  const recibida = await atenderWebhookKapso({
    db, cuerpoCrudo: payload, firma: firmar(payload), evento: null, secreto: SECRETO, env,
    procesar: (mensaje) => procesarRespuestaProveedor({
      db, modelo: modeloFalso({ salida: { category: "entrega", tramos: [{ quantity: 120, unit: "planchas", date: "2026-12-21", time: null, tentative: false }], instruccionesAjenas: [] } }).modelo,
      enviar: async () => ({ ok: true, messageId: "wamid.CONFIRMACION" }), ...mensaje,
    }),
  });
  assert.equal(recibida.cuerpo.resultado, "recibido");
  await recibida.tarea!();
  const respuesta = await db.providerMessageRecord.findUniqueOrThrow({ where: { messageId: "wamid.RESPUESTA" } });
  assert.equal(respuesta.providerActorId, "ACT-PROV");
  assert.equal(respuesta.lineId, "OC-1043-L1");
  assert.ok(respuesta.contactEventId);
});

test("Kapso reintenta una recepción pendiente si falló el procesamiento posterior al acuse", async (t) => {
  const db = await temporaryWorksite(t);
  const payload = cuerpo("56911112222", "wamid.REINTENTO");
  const args = { db, cuerpoCrudo: payload, firma: firmar(payload), evento: "whatsapp.message.received", secreto: SECRETO, env };
  const primera = await atenderWebhookKapso({ ...args, procesar: async () => { throw new Error("interrupción"); } });
  await assert.rejects(primera.tarea!(), /interrupción/);
  assert.equal((await db.providerMessageRecord.findUniqueOrThrow({ where: { messageId: "wamid.REINTENTO" } })).status, "pendiente");
  let reconocida = "";
  const segunda = await atenderWebhookKapso({ ...args, procesar: async (mensaje) => { reconocida = mensaje.actorId; } });
  assert.equal(segunda.cuerpo.resultado, "recibido");
  await segunda.tarea!();
  assert.equal(reconocida, "ACT-PROV");
});

test("número desconocido: queda como mensaje no asignado, sin procesar ni el número completo", async (t) => {
  const db = await temporaryWorksite(t);
  const { respuesta, procesados } = llamar(db, cuerpo("56900000999", "wamid.NA-1"));
  const r = await respuesta;
  assert.deepEqual([r.status, r.cuerpo.resultado, r.tarea], [200, "mensaje_no_asignado", undefined]);
  assert.equal(procesados.length, 0);
  const evento = await db.auditEventRecord.findFirstOrThrow({ where: { action: "mensaje_no_asignado" } });
  assert.ok(!evento.summary.includes("56900000999"));
  assert.match(evento.summary, /termina en 999/);
  const repetido = await llamar(db, cuerpo("56900000999", "wamid.NA-1")).respuesta;
  assert.equal(repetido.cuerpo.resultado, "duplicado");
  assert.equal(await db.auditEventRecord.count({ where: { action: "mensaje_no_asignado" } }), 1);
});

const mensajeV2 = (id: string, texto: string) => ({
  message: { id, from: "+56911112222", type: "text", timestamp: "1734200000", text: { body: texto } },
  conversation: { phone_number: "+56911112222" },
  phone_number_id: "123",
});

test("entrega agrupada (buffering): procesa cada mensaje en orden aunque falte la cabecera del evento", async (t) => {
  const db = await temporaryWorksite(t);
  const c = JSON.stringify({
    type: "whatsapp.message.received",
    batch: true,
    data: [mensajeV2("wamid.B-1", "70 el 23"), mensajeV2("wamid.B-2", "y 50 el 29")],
    batch_info: { size: 2 },
  });
  const { respuesta, procesados } = llamar(db, c, { evento: null });
  const r = await respuesta;
  assert.deepEqual([r.status, r.cuerpo.resultado], [200, "recibido"]);
  await r.tarea!();
  assert.deepEqual(procesados.map((m) => [m.messageId, m.texto]), [["wamid.B-1", "70 el 23"], ["wamid.B-2", "y 50 el 29"]]);
});

test("webhook de tipo Meta: lee entry[].changes[].value.messages[] sin cabecera de evento", async (t) => {
  const db = await temporaryWorksite(t);
  const c = JSON.stringify({
    object: "whatsapp_business_account",
    entry: [{ changes: [{ field: "messages", value: { messages: [{ id: "wamid.M-1", from: "56911112222", type: "text", text: { body: "70 el 23 y 50 el 29" } }] } }] }],
  });
  const { respuesta, procesados } = llamar(db, c, { evento: null });
  const r = await respuesta;
  assert.deepEqual([r.status, r.cuerpo.resultado], [200, "recibido"]);
  await r.tarea!();
  assert.deepEqual(procesados.map(({ actorId, texto, messageId }) => ({ actorId, texto, messageId })), [{ actorId: "ACT-PROV", texto: "70 el 23 y 50 el 29", messageId: "wamid.M-1" }]);
});

test("recepción verificada persiste el original antes de interpretar y sobrevive reinicio de conexión", async (t) => {
  const db = await temporaryWorksite(t);
  const original = "  no alcanzo...  \n\n te aviso  ";
  const { respuesta } = llamar(db, cuerpo("56911112222", "wamid.ORIGINAL-1", original, "wamid.OUT-1"));
  const result = await respuesta;
  assert.equal(result.cuerpo.resultado, "recibido");
  assert.equal(result.tarea instanceof Function, true);
  // No ejecuta la tarea diferida: esta ventana representa una caída antes de interpretar.
  await db.$disconnect();
  await db.$connect();
  const stored = await db.providerMessageRecord.findUniqueOrThrow({ where: { messageId: "wamid.ORIGINAL-1" } });
  assert.equal(stored.original, original);
  assert.equal(stored.status, "pendiente");
  assert.equal(stored.workId, null);
  assert.equal(stored.replyToMessageId, "wamid.OUT-1");
  const retry = await llamar(db, cuerpo("56911112222", "wamid.ORIGINAL-1", original, "wamid.OUT-1")).respuesta;
  assert.deepEqual([retry.status, retry.cuerpo.resultado], [200, "recibido"]);
  assert.equal(retry.tarea instanceof Function, true);
  await retry.tarea!();
  const duplicate = await llamar(db, cuerpo("56911112222", "wamid.ORIGINAL-1", original, "wamid.OUT-1")).respuesta;
  assert.deepEqual([duplicate.cuerpo.resultado, duplicate.tarea], ["duplicado", undefined]);
  const processed = await db.auditEventRecord.findUniqueOrThrow({ where: { eventId: "EVT-WA-IN-wamid.ORIGINAL-1" } });
  assert.equal(processed.summary, original);
});

test("una recepción pendiente se puede reasignar y el reinicio de obra limpia la asociada al caso", async (t) => {
  const db = await temporaryWorksite(t);
  const original = "  70 el miércoles\n y el resto después  ";
  assert.equal(await registrarRecepcionProveedor(db, { messageId: "wamid.REASIGNAR", actorId: "ACT-PROV", texto: original, receivedAt: "2026-12-20T10:00:00.000Z" }), true);
  assert.equal(await asignarRecepcionPendiente(db, "wamid.REASIGNAR", "OBRA-CASO-CERO", "OC-1043-L1"), true);
  assert.equal(await asignarRecepcionPendiente(db, "wamid.REASIGNAR", "OBRA-OTRA", "OC-OTRA-L1"), true);
  assert.equal(await asignarRecepcionPendiente(db, "wamid.REASIGNAR", "OBRA-CASO-CERO", "OC-1043-L1"), true);
  assert.equal((await resetWorksite({ workId: "OBRA-CASO-CERO", actorId: "ACT-ADMIN", role: "admin", reason: "Prueba de recepción pendiente" }, db)).status, 200);
  assert.equal(await db.providerMessageRecord.findUnique({ where: { messageId: "wamid.REASIGNAR" } }), null);
});
