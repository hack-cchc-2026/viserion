// Ensayo manual de S3 contra SQLite real con el esquema de S0. Usa una base temporal.
// Uso: pnpm --filter @reagenda/agent ensayo:sqlite. No corre en CI.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";

// El cliente generado por Prisma importa sin extensión; se resuelve igual que en las pruebas de S0.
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
const tmp = mkdtempSync(path.join(os.tmpdir(), "leadway-s3-"));
const url = `file:${path.join(tmp, "ensayo.db")}`;
execFileSync(path.join(dbDir, "node_modules/.bin/prisma"), ["db", "push"], { cwd: dbDir, env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });

const { createPrismaClient } = await import("@reagenda/db");
const { loadWorksite, resetWorksite, getCurrentWorksite } = await import("@reagenda/db/s0");
const { prepararConsulta, clavesConsultadas, registrarDecision, hayCompromisoConfirmado, guardarCompromiso, compromisosDeLinea, compromisoVigente, decidirLlegada } = await import("../src/index.ts");
const obraMock = (await import("../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json", { with: { type: "json" } })).default;
const respuesta = (await import("../../db/src/contracts/mocks/caso-cero-ptab/03-respuesta-interpretada.json", { with: { type: "json" } })).default;

const db = createPrismaClient(url);
const admin = { actorId: "ACT-ADMIN", role: "admin" as const };
try {
  const carga = await loadWorksite(obraMock as never, admin, db);
  assert.equal(carga.status, 200, JSON.stringify(carga));
  const obra = (await getCurrentWorksite(obraMock.workId, db))!;

  const ciclo = async () => {
    const d = prepararConsulta({
      obra, lineId: "OC-1043-L1",
      clavesEnviadas: await clavesConsultadas(db, obra.workId),
      compromisoConfirmado: await hayCompromisoConfirmado(db, obra.workId, "OC-1043-L1", obra.revision),
    });
    return { accion: d.accion, registro: await registrarDecision(db, d), d };
  };

  const primera = await ciclo();
  console.log("1ª revisión:", primera.accion, primera.registro);
  assert.deepEqual([primera.accion, primera.registro], ["enviar", "registrada"]);
  const segunda = await ciclo();
  console.log("2ª revisión:", segunda.accion, segunda.registro);
  assert.equal(segunda.accion, "omitir");
  console.log("registro simultáneo del mismo evento:", await registrarDecision(db, primera.d));

  const c = { ...respuesta, revision: obra.revision } as never;
  console.log("compromiso:", await guardarCompromiso(db, c), "/ repetido:", await guardarCompromiso(db, c));
  console.log("confirmado en base:", await hayCompromisoConfirmado(db, obra.workId, "OC-1043-L1", obra.revision));

  // Repetición o desfase con lo leído de vuelta desde SQLite.
  const corrige = structuredClone(c) as typeof respuesta;
  corrige.eventId = "EVT-COMP-OC1043-02";
  corrige.evidence.sourceRecordId = "MSG-PROV-02";
  corrige.evidence.receivedAt = corrige.evidence.observedAt = "2026-12-14T09:00:00-03:00";
  corrige.tranches = [{ quantity: 120, unit: "plancha", date: "2026-12-16", time: null }];
  const vieja = structuredClone(c) as typeof respuesta;
  vieja.eventId = "EVT-COMP-OC1043-00";
  vieja.evidence.sourceRecordId = "MSG-PROV-00";
  vieja.evidence.receivedAt = vieja.evidence.observedAt = "2026-12-14T08:00:00-03:00";
  const leer = async () => compromisosDeLinea(db, obra.workId, "OC-1043-L1");
  const antes = await leer();
  console.log("corrección:", decidirLlegada(compromisoVigente(antes), corrige as never, antes).decision);
  await guardarCompromiso(db, corrige as never);
  const despues = await leer();
  console.log("respuesta antigua:", decidirLlegada(compromisoVigente(despues), vieja as never, despues).decision);
  const vigente = compromisoVigente(despues)!;
  console.log("vigente desde SQLite:", vigente.eventId, "total", vigente.tranches.reduce((t, x) => t + x.quantity, 0));
  assert.equal(vigente.eventId, "EVT-COMP-OC1043-02");

  const reinicio = await resetWorksite({ workId: obra.workId, ...admin, reason: "Ensayo S3" }, db);
  assert.equal(reinicio.status, 200, JSON.stringify(reinicio));
  const tras = await ciclo();
  console.log("tras reinicio de obra:", tras.accion, tras.registro);
  assert.deepEqual([tras.accion, tras.registro], ["enviar", "registrada"]);
  console.log("ENSAYO OK");
} finally {
  await db.$disconnect();
  rmSync(tmp, { recursive: true, force: true });
}
