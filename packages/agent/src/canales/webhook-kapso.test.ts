// Webhook de Kapso (add-live-multiuser-chat 2.2) contra SQLite temporal, sin red ni modelo.
// Escenarios de supplier-messaging: «Firma inválida», «Aviso repetido», «Número desconocido» y
// evento distinto de whatsapp.message.received.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { temporaryWorksite } from "../orquestador/test-support.ts";
import { atenderWebhookKapso, type MensajeDeProveedor } from "./webhook-kapso.ts";

const SECRETO = "secreto-sintetico";
const env = { KAPSO_PROVEEDOR_ACT_PROV: "56911112222" };
const cuerpo = (from: string, id = "wamid.IN-1") =>
  JSON.stringify({ message: { id, from, type: "text", timestamp: "1734200000", text: { body: "70 el 16 y 50 el 21" } }, phone_number_id: "123" });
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
          occurredAt: "2026-12-14T09:00:00-03:00", evidenceJson: "{}", resultingPlanVersion: 1,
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
  assert.deepEqual(primera.procesados, [{ actorId: "ACT-PROV", texto: "70 el 16 y 50 el 21", messageId: "wamid.IN-1" }]);

  const segunda = llamar(db, cuerpo("56911112222"));
  const r2 = await segunda.respuesta;
  assert.deepEqual([r2.status, r2.cuerpo.resultado, r2.tarea], [200, "duplicado", undefined]);
  assert.equal(segunda.procesados.length, 0);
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
    data: [mensajeV2("wamid.B-1", "70 el 16"), mensajeV2("wamid.B-2", "y 50 el 21")],
    batch_info: { size: 2 },
  });
  const { respuesta, procesados } = llamar(db, c, { evento: null });
  const r = await respuesta;
  assert.deepEqual([r.status, r.cuerpo.resultado], [200, "recibido"]);
  await r.tarea!();
  assert.deepEqual(procesados.map((m) => [m.messageId, m.texto]), [["wamid.B-1", "70 el 16"], ["wamid.B-2", "y 50 el 21"]]);
});

test("webhook de tipo Meta: lee entry[].changes[].value.messages[] sin cabecera de evento", async (t) => {
  const db = await temporaryWorksite(t);
  const c = JSON.stringify({
    object: "whatsapp_business_account",
    entry: [{ changes: [{ field: "messages", value: { messages: [{ id: "wamid.M-1", from: "56911112222", type: "text", text: { body: "70 el 16 y 50 el 21" } }] } }] }],
  });
  const { respuesta, procesados } = llamar(db, c, { evento: null });
  const r = await respuesta;
  assert.deepEqual([r.status, r.cuerpo.resultado], [200, "recibido"]);
  await r.tarea!();
  assert.deepEqual(procesados, [{ actorId: "ACT-PROV", texto: "70 el 16 y 50 el 21", messageId: "wamid.M-1" }]);
});
