// Corrida transmitida del agente (add-live-multiuser-chat 5.1) con un modelo falso que transmite,
// contra SQLite temporal: mismas compuertas y trazas que la corrida completa, texto progresivo y cierre.
import { test } from "node:test";
import assert from "node:assert/strict";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import type { ModeloLenguaje } from "../extraer.ts";
import { temporaryWorksite } from "../orquestador/test-support.ts";
import { transmitirAgenteConHerramientas } from "./ejecutor.ts";

const carla = { actorId: "ACT-TERRENO", role: "site_manager" as const, workId: "OBRA-CASO-CERO" };
const uso = {
  inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 20, text: 20, reasoning: undefined },
};

/** Primer paso: llama a evaluar_cuadrillas. Segundo paso: responde en dos trozos de texto. */
function modeloQueTransmite() {
  let llamada = 0;
  const modelo = new MockLanguageModelV4({
    doStream: async () => {
      llamada += 1;
      const chunks: unknown[] =
        llamada === 1
          ? [
              { type: "stream-start" as const, warnings: [] },
              { type: "tool-call" as const, toolCallId: "t1", toolName: "evaluar_cuadrillas", input: JSON.stringify({ lineId: "OC-1043-L1" }) },
              { type: "finish" as const, finishReason: { unified: "tool-calls" as const, raw: undefined }, usage: uso },
            ]
          : [
              { type: "stream-start" as const, warnings: [] },
              { type: "text-start" as const, id: "x" },
              { type: "text-delta" as const, id: "x", delta: "Revisé la cobertura: " },
              { type: "text-delta" as const, id: "x", delta: "**faltan planchas** el jueves." },
              { type: "text-end" as const, id: "x" },
              { type: "finish" as const, finishReason: { unified: "stop" as const, raw: undefined }, usage: uso },
            ];
      // Partes del protocolo V4 de modelo de lenguaje; el tipo exacto no aporta a la prueba.
      return { stream: simulateReadableStream({ chunks }) } as never;
    },
  });
  return { modelo: modelo as ModeloLenguaje, llamadas: () => llamada };
}

test("transmite el texto por partes, ejecuta la herramienta con traza y cierra con el texto limpio", async (t) => {
  const db = await temporaryWorksite(t);
  const { modelo, llamadas } = modeloQueTransmite();
  const r = await transmitirAgenteConHerramientas({ db, modelo, actor: carla, mode: "review", promptUsuario: "¿Cómo vamos?" });
  assert.equal(r.ok, true);
  if (!r.ok) return;

  const deltas: string[] = [];
  const herramientas: string[] = [];
  for await (const parte of r.partes) {
    if (parte.type === "text-delta") deltas.push(parte.text);
    if (parte.type === "tool-call") herramientas.push(parte.toolName);
  }
  assert.deepEqual(deltas, ["Revisé la cobertura: ", "**faltan planchas** el jueves."]);
  assert.deepEqual(herramientas, ["evaluar_cuadrillas"]);

  const cierre = await r.cierre;
  assert.equal(cierre.ok, true);
  assert.equal(cierre.ok && cierre.respuestaTexto, "Revisé la cobertura: faltan planchas el jueves.");
  assert.equal(cierre.ok && cierre.iteraciones, 2);
  assert.ok(cierre.traza.some((x) => x.tool === "evaluar_cuadrillas"), "la herramienta queda en la traza");
  assert.equal(llamadas(), 2);
  assert.ok(await db.auditEventRecord.count({ where: { action: "tool:evaluar_cuadrillas" } }) >= 1);
});

test("la corrida termina y se registra aunque nadie lea la transmisión", async (t) => {
  const db = await temporaryWorksite(t);
  const { modelo } = modeloQueTransmite();
  const r = await transmitirAgenteConHerramientas({ db, modelo, actor: carla, mode: "review", promptUsuario: "¿Cómo vamos?" });
  assert.equal(r.ok, true);
  const cierre = r.ok ? await r.cierre : null;
  assert.equal(cierre?.ok, true);
  assert.ok(await db.auditEventRecord.count({ where: { action: "tool:evaluar_cuadrillas" } }) >= 1);
});

test("mismas compuertas: en pausa responde 409 sin llamar al modelo; otro cargo, 403", async (t) => {
  const db = await temporaryWorksite(t);
  const { modelo, llamadas } = modeloQueTransmite();
  const luis = { actorId: "ACT-SUB-TB", role: "subcontractor" as const, workId: "OBRA-CASO-CERO" };
  const ajeno = await transmitirAgenteConHerramientas({ db, modelo, actor: luis, mode: "review", promptUsuario: "hola" });
  assert.deepEqual([ajeno.ok, !ajeno.ok && ajeno.status], [false, 403]);

  await db.work.update({ where: { workId: carla.workId }, data: { agentPaused: true } });
  const pausa = await transmitirAgenteConHerramientas({ db, modelo, actor: carla, mode: "review", promptUsuario: "hola" });
  assert.deepEqual([pausa.ok, !pausa.ok && pausa.status], [false, 409]);
  assert.equal(llamadas(), 0);
});
