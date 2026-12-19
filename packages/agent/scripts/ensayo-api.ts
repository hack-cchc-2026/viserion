// Ensayo de punta a punta de S3 con el modelo real y SQLite real (base temporal).
// Gasta tokens (3 llamadas): no corre en CI. Uso: pnpm --filter @reagenda/agent ensayo:api
// Mensajes propios y sintéticos; no usar los de la prueba ciega de Vichi (plan 1.6).
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.(?:[cm]?[jt]s|json)$/.test(specifier) && context.parentURL?.startsWith("file:")) {
      const base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      for (const c of [`${base}.ts`, path.join(base, "index.ts")]) if (existsSync(c)) return { url: pathToFileURL(c).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../db");
const tmp = mkdtempSync(path.join(os.tmpdir(), "leadway-s3-api-"));
const url = `file:${path.join(tmp, "ensayo.db")}`;
execFileSync(path.join(dbDir, "node_modules/.bin/prisma"), ["db", "push"], { cwd: dbDir, env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });

const { default: Anthropic } = await import("@anthropic-ai/sdk");
const { createPrismaClient } = await import("@reagenda/db");
const { loadWorksite, getCurrentWorksite } = await import("@reagenda/db/s0");
const s3 = await import("../src/index.ts");
const obraMock = (await import("../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json", { with: { type: "json" } })).default;

// Cliente real que anota tokens y latencia de cada llamada.
const real = new Anthropic();
const llamadas: string[] = [];
let entrada = 0;
let salida = 0;
const cliente = {
  beta: { messages: { parse: async (...a: Parameters<typeof real.beta.messages.parse>) => {
    const t = Date.now();
    const r = await real.beta.messages.parse(...a);
    entrada += r.usage.input_tokens; salida += r.usage.output_tokens;
    llamadas.push(`${((Date.now() - t) / 1000).toFixed(1)} s, ${r.usage.input_tokens}/${r.usage.output_tokens} tokens`);
    return r;
  } } },
} as unknown as InstanceType<typeof Anthropic>;

const db = createPrismaClient(url);
try {
  assert.equal((await loadWorksite(obraMock as never, { actorId: "ACT-ADMIN", role: "admin" }, db)).status, 200);
  const obra = (await getCurrentWorksite(obraMock.workId, db))!;
  const linea = obra.purchaseOrderLines.find((l) => l.lineId === "OC-1043-L1")!;
  console.log(`Modelo: ${s3.modeloConfigurado()}\n`);

  // 1. Consulta a Rosa.
  const d = s3.prepararConsulta({ obra, lineId: linea.lineId!, clavesEnviadas: await s3.clavesConsultadas(db, obra.workId), compromisoConfirmado: false });
  assert.equal(d.accion, "enviar");
  assert.equal(await s3.registrarDecision(db, d), "registrada");
  if (d.accion === "enviar") console.log(`Agente → Rosa: ${d.mensaje.texto}\n`);

  const contexto = {
    workId: obra.workId, revision: obra.revision, lineId: linea.lineId!, materialId: linea.materialId,
    supplierId: linea.supplierId!, unit: linea.unit, openBalance: linea.ordered - linea.received,
    today: obra.simulatedNow.slice(0, 10),
  };

  // 2. Cada respuesta: descartar reentregas sin gastar tokens, interpretar, decidir y guardar.
  const recibir = async (id: string, hora: string, texto: string) => {
    const recibidos = await s3.compromisosDeLinea(db, obra.workId, contexto.lineId);
    if (recibidos.some((c) => c.evidence.sourceRecordId === `MSG-${id}`)) {
      console.log(`Rosa (${hora}): «${texto}»\n  → duplicado (detectado antes de llamar al modelo)\n`);
      return "duplicado";
    }
    const r = await s3.interpretarRespuesta(cliente, { eventId: `EVT-${id}`, messageId: `MSG-${id}`, original: texto, receivedAt: `2026-12-14T${hora}:00-03:00` }, contexto);
    const decision = s3.decidirLlegada(s3.compromisoVigente(recibidos), r.compromiso, recibidos).decision;
    if (decision !== "duplicado" && decision !== "desfasado") await s3.guardarCompromiso(db, r.compromiso);
    const tramos = r.compromiso.tranches.map((t) => `${t.quantity} el ${t.date}${t.time ? ` ${t.time}` : ""}`).join(" + ");
    console.log(`Rosa (${hora}): «${texto}»\n  → ${r.compromiso.status}${tramos ? `: ${tramos}` : ""}${r.compromiso.clarificationReason ? ` · ${r.compromiso.clarificationReason}` : ""}\n  → decisión: ${decision} (${llamadas.at(-1)})\n`);
    return decision;
  };

  const resultados = [
    await recibir("ROSA-1", "08:15", "Hola! De la OC-1043 alcanzo a mandarles 70 planchas el miércoles 16 y las 50 restantes el lunes 21."),
    await recibir("ROSA-2", "09:40", "Corrijo lo anterior: conseguí stock, las 120 planchas llegan juntas el miércoles 16 a las 10 de la mañana."),
    await recibir("ROSA-3", "10:05", "Oye, puede que se atrase un poco, no sé si alcanzo el miércoles, te confirmo."),
    await recibir("ROSA-1", "10:30", "Hola! De la OC-1043 alcanzo a mandarles 70 planchas el miércoles 16 y las 50 restantes el lunes 21."),
  ];

  const vigente = s3.compromisoVigente(await s3.compromisosDeLinea(db, obra.workId, contexto.lineId))!;
  const total = vigente.tranches.reduce((t, x) => t + x.quantity, 0);
  console.log(`Vigente: ${vigente.eventId} · ${vigente.tranches.map((t) => `${t.quantity} el ${t.date} ${t.time ?? ""}`.trim()).join(" + ")} · total ${total}`);
  console.log(`Consulta repetida tras las respuestas: ${s3.prepararConsulta({ obra, lineId: contexto.lineId, clavesEnviadas: await s3.clavesConsultadas(db, obra.workId), compromisoConfirmado: await s3.hayCompromisoConfirmado(db, obra.workId, contexto.lineId, obra.revision) }).accion}`);

  const esperado = ["reemplazar", "reemplazar", "aclarar", "duplicado"];
  const ok = JSON.stringify(resultados) === JSON.stringify(esperado) && vigente.eventId === "EVT-ROSA-2" && total === 120;
  console.log(`\n${ok ? "ENSAYO OK" : `ENSAYO CON DIFERENCIAS: esperado ${esperado.join(", ")}`}`);
  console.log(`Llamadas: ${llamadas.length} · tokens ${entrada} entrada / ${salida} salida · ≈ US$${((entrada * 2 + salida * 10) / 1e6).toFixed(4)}`);
  process.exitCode = ok ? 0 : 1;
} finally {
  await db.$disconnect();
  rmSync(tmp, { recursive: true, force: true });
}
