// Consulta a Rosa por WhatsApp desde «Revisar ahora» (add-live-multiuser-chat 1.2), con SQLite
// temporal, modelo falso y envío falso: sin red. Escenarios de supplier-messaging: «Consulta
// entregada a Rosa», «Revisión repetida», «Agente en pausa», «Falla del envío», «Sin guion» y «Con guion».
import { test } from "node:test";
import assert from "node:assert/strict";
import { construirConversacion } from "../orquestador/conversacion.ts";
import { revisarObra } from "../orquestador/revisar.ts";
import { carla, recordedModel, temporaryWorksite } from "../orquestador/test-support.ts";
import { compromisosDeLinea } from "../persistencia.ts";
import type { EnviarAProveedor } from "./proveedor.ts";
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
