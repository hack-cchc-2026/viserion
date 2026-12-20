// Consulta a Rosa por WhatsApp desde «Revisar ahora» (add-live-multiuser-chat 1.2), con SQLite
// temporal, modelo falso y envío falso: sin red. Escenarios de supplier-messaging: «Consulta
// entregada a Rosa», «Revisión repetida», «Agente en pausa», «Falla del envío», «Sin guion» y «Con guion».
import { test } from "node:test";
import assert from "node:assert/strict";
import { construirConversacion } from "../orquestador/conversacion.ts";
import { revisarObra } from "../orquestador/revisar.ts";
import { carla, recordedModel, temporaryWorksite } from "../orquestador/test-support.ts";
import { compromisosDeLinea } from "../persistencia.ts";
import { entregarContactoPersistente, type EnviarAProveedor } from "./proveedor.ts";
import type { PrismaClient } from "@reagenda/db";
import type { ResultadoEnvio } from "./kapso.ts";

function envioFalso(resultado: ResultadoEnvio = { ok: true, messageId: "wamid.FALSO" }) {
  const enviados: Array<{ actorId: string; texto: string }> = [];
  const enviar: EnviarAProveedor = async (m) => {
    enviados.push(m);
    return resultado;
  };
  return { enviar, enviados };
}

const envios = (db: Awaited<ReturnType<typeof temporaryWorksite>>) =>
  db.auditEventRecord.findMany({ where: { action: "envio_whatsapp" } });

test("sin guion: Rosa recibe una sola consulta por WhatsApp y no se registra compromiso ni propuesta", async (t) => {
  const db = await temporaryWorksite(t);
  const { enviar, enviados } = envioFalso();
  const r = await revisarObra({ db, modelo: recordedModel(), actor: carla, enviar });
  assert.equal(r.ok, true);
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].actorId, "ACT-PROV");
  assert.match(enviados[0].texto, /OC-1043/);
  assert.match(enviados[0].texto, /120/);

  const [envio] = await envios(db);
  const evidencia = JSON.parse(envio.evidenceJson);
  assert.equal(evidencia.outcome, "enviado");
  assert.equal(evidencia.toActorId, "ACT-PROV");
  assert.equal(evidencia.channelMessageId, "wamid.FALSO");
  const consulta = await db.auditEventRecord.findFirstOrThrow({ where: { action: "consultar_proveedor" } });
  assert.equal(JSON.parse(consulta.evidenceJson).toActorId, "ACT-PROV");

  assert.equal((await compromisosDeLinea(db, carla.workId, "OC-1043-L1")).length, 0);
  assert.equal(await db.alternativeProposalRecord.count(), 0);
  const chat = (await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId }))!;
  const textos = chat.entries.map((e) => ("text" in e ? e.text : null));
  assert.ok(textos.includes("Se la envié a Rosa por WhatsApp."), "el chat interno muestra la entrega");
});

test("revisión repetida: no hay segundo mensaje a Rosa ni segunda llamada", async (t) => {
  const db = await temporaryWorksite(t);
  const { enviar, enviados } = envioFalso();
  await revisarObra({ db, modelo: recordedModel(), actor: carla, enviar });
  assert.deepEqual(await revisarObra({ db, modelo: recordedModel(), actor: carla, enviar }), { ok: true, consultas: 0, compromisos: 0, propuestas: 0 });
  assert.equal(enviados.length, 1);
  assert.equal((await envios(db)).length, 1);
});

test("agente en pausa: no se envía nada y el intento queda bloqueado", async (t) => {
  const db = await temporaryWorksite(t);
  await db.work.update({ where: { workId: carla.workId }, data: { agentPaused: true } });
  const { enviar, enviados } = envioFalso();
  const r = await revisarObra({ db, modelo: recordedModel(), actor: carla, enviar });
  assert.equal(r.ok, false);
  assert.equal(enviados.length, 0);
  assert.equal((await envios(db)).length, 0);
  assert.equal(await db.auditEventRecord.count({ where: { action: "consulta_bloqueada" } }), 1);
});

test("falla del envío: la consulta queda registrada, el chat lo dice y no hay compromiso", async (t) => {
  const db = await temporaryWorksite(t);
  const { enviar } = envioFalso({ ok: false, motivo: "canal_no_configurado" });
  assert.equal((await revisarObra({ db, modelo: recordedModel(), actor: carla, enviar })).ok, true);
  const [envio] = await envios(db);
  assert.equal(JSON.parse(envio.evidenceJson).outcome, "fallido");
  assert.equal(envio.reason, "canal_no_configurado");
  assert.equal(await db.auditEventRecord.count({ where: { action: "consultar_proveedor" } }), 1);
  assert.equal((await compromisosDeLinea(db, carla.workId, "OC-1043-L1")).length, 0);
  const chat = (await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId }))!;
  assert.ok(chat.entries.some((e) => "text" in e && e.text?.startsWith("No pude enviar la consulta a Rosa por WhatsApp")));
});

test("con guion: se usa la respuesta del guion igual que antes y no se envía nada por WhatsApp", async (t) => {
  const db = await temporaryWorksite(t);
  const { enviar, enviados } = envioFalso();
  const r = await revisarObra({ db, modelo: recordedModel(), actor: carla, enviar, respuestasGuionadas: true });
  assert.deepEqual(r, { ok: true, consultas: 1, compromisos: 1, propuestas: 1 });
  assert.equal(enviados.length, 0);
  assert.equal((await envios(db)).length, 0);
});

test("con herramientas y sin guion: el agente solo avisa y consulta, y la consulta sale por WhatsApp", async (t) => {
  const db = await temporaryWorksite(t);
  const { enviar, enviados } = envioFalso();
  let disponibles: string[] = [];
  const r = await revisarObra({
    db,
    modelo: recordedModel(),
    actor: carla,
    usarHerramientas: true,
    enviar,
    runner: async ({ herramientas }) => {
      disponibles = Object.keys(herramientas);
      const opts = { toolCallId: "t1", messages: [] } as never;
      const res = await herramientas.contactar_proveedores.execute!({ lineId: "OC-1043-L1" }, opts);
      assert.equal((res as { whatsapp?: string }).whatsapp, "enviado");
      return { textoFinal: "Consulté a Rosa.", iteraciones: 1 };
    },
  });
  assert.equal(r.ok, true);
  assert.deepEqual(disponibles.sort(), ["contactar_proveedores", "notificar_usuarios"]);
  assert.equal(enviados.length, 1);
  assert.equal(await db.alternativeProposalRecord.count(), 0);
});

test("contacto persistente: una acción concurrente reserva una sola llamada y guarda el resultado", async (t) => {
  const db = await temporaryWorksite(t);
  const { enviar, enviados } = envioFalso();
  const obra = { workId: carla.workId, revision: 1, planVersion: 1, actors: [{ actorId: "ACT-PROV", personaName: "Rosa", role: "supplier" }] } as never;
  const args = { obra, eventId: "EVT-WA-COMUN-1", workItemId: "P-TAB", toActorId: "ACT-PROV", texto: "consulta", occurredAt: "2026-12-20T10:00:00.000Z", enviar };
  const r = await Promise.all([entregarContactoPersistente(db, args), entregarContactoPersistente(db, args)]);
  assert.equal(enviados.length, 1);
  assert.equal(r.filter((x) => x.estado === "registrado").length, 1);
  const event = await db.auditEventRecord.findUniqueOrThrow({ where: { eventId: "EVT-WA-COMUN-1" } });
  assert.equal(JSON.parse(event.evidenceJson).outcome, "enviado");
});

test("contacto persistente: aceptación incierta y rechazo quedan guardados y no se reintentan", async (t) => {
  const db = await temporaryWorksite(t);
  let llamadas = 0;
  const obra = { workId: carla.workId, revision: 1, planVersion: 1, actors: [{ actorId: "ACT-PROV", personaName: "Rosa", role: "supplier" }] } as never;
  const base = { obra, workItemId: "P-TAB", toActorId: "ACT-PROV", texto: "consulta", occurredAt: "2026-12-20T10:00:00.000Z", enviar: async () => { llamadas++; return { ok: false, motivo: "red" } as const; } };
  const incierto = await entregarContactoPersistente(db, { ...base, eventId: "EVT-WA-INCIERTO" });
  assert.equal(incierto.estado, "incierto");
  assert.equal(JSON.parse((await db.auditEventRecord.findUniqueOrThrow({ where: { eventId: "EVT-WA-INCIERTO" } })).evidenceJson).outcome, "incierto");
  assert.equal((await entregarContactoPersistente(db, { ...base, eventId: "EVT-WA-INCIERTO" })).estado, "duplicado");

  const rechazo = await entregarContactoPersistente(db, { ...base, eventId: "EVT-WA-RECHAZO", enviar: async () => { llamadas++; return { ok: false, motivo: "rechazado" } as const; } });
  assert.equal(rechazo.estado, "registrado");
  assert.equal(JSON.parse((await db.auditEventRecord.findUniqueOrThrow({ where: { eventId: "EVT-WA-RECHAZO" } })).evidenceJson).outcome, "fallido");
  assert.equal(llamadas, 2);
});

test("contacto persistente: pausa bloquea antes del transporte y conserva el guion sin envío", async (t) => {
  const db = await temporaryWorksite(t);
  await db.work.update({ where: { workId: carla.workId }, data: { agentPaused: true } });
  let llamadas = 0;
  const r = await entregarContactoPersistente(db, {
    obra: { workId: carla.workId, revision: 1, planVersion: 1, actors: [{ actorId: "ACT-PROV", personaName: "Rosa", role: "supplier" }] } as never,
    eventId: "EVT-WA-PAUSA", workItemId: "P-TAB", toActorId: "ACT-PROV", texto: "consulta", occurredAt: "2026-12-20T10:00:00.000Z",
    enviar: async () => { llamadas++; return { ok: true, messageId: "wamid" }; },
  });
  assert.equal(r.estado, "pausado");
  assert.equal(llamadas, 0);
  assert.equal(await db.auditEventRecord.count({ where: { eventId: "EVT-WA-PAUSA" } }), 0);
});

test("contacto persistente: no envía a un destinatario que no sea proveedor autorizado de la obra", async (t) => {
  const db = await temporaryWorksite(t);
  let llamadas = 0;
  const r = await entregarContactoPersistente(db, {
    obra: { workId: carla.workId, revision: 1, planVersion: 1, actors: [{ actorId: carla.actorId, personaName: "Carla", role: "site_manager" }] } as never,
    eventId: "EVT-WA-DST-AJENO", workItemId: "P-TAB", toActorId: carla.actorId, texto: "consulta", occurredAt: "2026-12-20T10:00:00.000Z",
    enviar: async () => { llamadas++; return { ok: true, messageId: "wamid" }; },
  });
  assert.equal(r.estado, "destinatario_invalido");
  assert.equal(llamadas, 0);
  assert.equal(await db.auditEventRecord.count({ where: { eventId: "EVT-WA-DST-AJENO" } }), 0);
});

test("contacto persistente: corte tras la llamada deja el intento incierto y el reinicio lógico no repite", async (t) => {
  const db = await temporaryWorksite(t);
  const obra = { workId: carla.workId, revision: 1, planVersion: 1, actors: [{ actorId: "ACT-PROV", personaName: "Rosa", role: "supplier" }] } as never;
  let llamadas = 0;
  const dbConCorte = new Proxy(db, {
    get(target, property) {
      if (property !== "auditEventRecord") return Reflect.get(target, property, target);
      return new Proxy(target.auditEventRecord, {
        get(delegate, method) {
          if (method === "update") return async () => { throw new Error("proceso interrumpido antes de guardar la aceptación"); };
          const value = Reflect.get(delegate, method, delegate);
          return typeof value === "function" ? value.bind(delegate) : value;
        },
      });
    },
  }) as PrismaClient;
  await assert.rejects(entregarContactoPersistente(dbConCorte, {
    obra, eventId: "EVT-WA-CORTE", workItemId: "P-TAB", toActorId: "ACT-PROV", texto: "consulta", occurredAt: "2026-12-20T10:00:00.000Z",
    enviar: async () => { llamadas++; return { ok: true, messageId: "wamid" }; },
  }), /proceso interrumpido/);
  assert.equal(JSON.parse((await db.auditEventRecord.findUniqueOrThrow({ where: { eventId: "EVT-WA-CORTE" } })).evidenceJson).outcome, "iniciado");
  await db.$disconnect();
  await db.$connect();
  assert.equal((await entregarContactoPersistente(db, {
    obra, eventId: "EVT-WA-CORTE", workItemId: "P-TAB", toActorId: "ACT-PROV", texto: "consulta", occurredAt: "2026-12-20T10:00:00.000Z",
    enviar: async () => { llamadas++; return { ok: true, messageId: "wamid" }; },
  })).estado, "duplicado");
  assert.equal(llamadas, 1);
});
