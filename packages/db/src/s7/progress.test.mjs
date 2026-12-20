import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !/\.(?:[cm]?[jt]s|json)$/.test(specifier) &&
      context.parentURL?.startsWith("file:")
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const tsCandidate = path.resolve(parentDir, `${specifier}.ts`);
      if (existsSync(tsCandidate)) return { url: pathToFileURL(tsCandidate).href, shortCircuit: true };
      const indexCandidate = path.resolve(parentDir, specifier, "index.ts");
      if (existsSync(indexCandidate)) return { url: pathToFileURL(indexCandidate).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPackageDir = path.resolve(__dirname, "../..");
const { createPrismaClient } = await import("../index.ts");
const { CASO_CERO_WORK_ID, getCurrentWorksite, loadCasoCeroFromCsvDir, loadWorksite } = await import("../s0/index.ts");
const { getDailyProgressSummaries, submitDailyProgress } = await import("./index.ts");
const { evaluarObra } = await import("../../../engine/src/evaluar-obra.ts");

function createTempDb() {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "leadway-s7-progress-"));
  const databaseUrl = `file:${path.join(tmpDir, "test.db")}`;
  execFileSync(path.join(dbPackageDir, "node_modules/.bin/prisma"), ["db", "push"], {
    cwd: dbPackageDir,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "pipe",
  });
  const client = createPrismaClient(databaseUrl);
  return {
    client,
    cleanup: async () => {
      await client.$disconnect();
      rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}

async function seed(client) {
  const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { actorId: "ACT-ADMIN", role: "admin" }, client);
  assert.equal(loaded.ok, true);
  return getCurrentWorksite(CASO_CERO_WORK_ID, client);
}

test("HU-11: P-MOL pasa a 65 %, desviación -10 m y saldos 10/70 sin duplicar el reenvío", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const before = await seed(client);
    const planBefore = JSON.stringify(before.plan);
    const stockBefore = JSON.stringify(before.inventory);
    const actor = { actorId: "ACT-TERRENO", role: "site_manager", workId: CASO_CERO_WORK_ID };
    assert.equal((await submitDailyProgress({ actor, reportDate: "2026-12-11", lines: [{ assignmentId: "MOL0", executedQuantity: 100, laborHours: 10 }], db: client })).ok, true);
    const currentPart = { actor, reportDate: "2026-12-14", lines: [{ assignmentId: "MOL1", executedQuantity: 30, laborHours: 5 }], db: client };
    const first = await submitDailyProgress(currentPart);
    const repeated = await submitDailyProgress(currentPart);
    assert.equal(first.ok, true);
    assert.equal(repeated.ok, true);

    const summary = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-14", client)).find((item) => item.workItemId === "P-MOL");
    assert.deepEqual({
      total: summary.totalQuantity,
      progress: summary.progress,
      deviation: summary.deviation,
      executed: summary.executedQuantity,
      todayPlanned: summary.dailyPlannedQuantity,
      todayExecuted: summary.dailyExecutedQuantity,
      todayRemaining: summary.dailyRemainingQuantity,
      totalRemaining: summary.remainingTotalQuantity,
      lastReportDate: summary.lastReportDate,
    }, {
      total: 200,
      progress: 65,
      deviation: -10,
      executed: 130,
      todayPlanned: 40,
      todayExecuted: 30,
      todayRemaining: 10,
      totalRemaining: 70,
      lastReportDate: "2026-12-14",
    });
    assert.equal(await client.dailyProgressReport.count({ where: { workId: CASO_CERO_WORK_ID } }), 2);
    assert.equal(await client.dailyProgressEntry.count({ where: { workId: CASO_CERO_WORK_ID } }), 2);
    const events = await client.auditEventRecord.count({ where: { workId: CASO_CERO_WORK_ID, action: "registrar_parte_diario", workItemId: "P-MOL" } });
    assert.equal(events, 2);

    const current = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(JSON.stringify(current.plan), planBefore);
    assert.equal(JSON.stringify(current.inventory), stockBefore);
    const [evaluation] = evaluarObra({
      obra: current,
      entregasPorRequerimiento: {},
      progresoPorPartida: { "P-MOL": { progress: summary.progress, deviation: summary.deviation } },
    }).filter((item) => item.workItemId === "P-MOL");
    assert.equal(evaluation.progress, 65);
    assert.equal(evaluation.deviation, -10);
  } finally {
    await cleanup();
  }
});

test("HU-11: distingue parte ausente de cero explícito y valida rol, jornada y valores", async () => {
  const { client, cleanup } = createTempDb();
  try {
    await seed(client);
    const actor = { actorId: "ACT-TERRENO", role: "site_manager", workId: CASO_CERO_WORK_ID };
    const absent = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-14", client)).find((item) => item.workItemId === "P-MOL");
    assert.equal(absent.progress, null);
    assert.equal(absent.dailyExecutedQuantity, null);
    assert.equal(absent.reportedForDate, false);

    assert.equal((await submitDailyProgress({ actor, reportDate: "2026-12-14", lines: [{ assignmentId: "MOL1", executedQuantity: 0, laborHours: 0 }], db: client })).ok, true);
    const zero = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-14", client)).find((item) => item.workItemId === "P-MOL");
    assert.equal(zero.progress, 0);
    assert.equal(zero.dailyExecutedQuantity, 0);
    assert.equal(zero.dailyRemainingQuantity, 40);
    assert.equal(zero.reportedForDate, true);

    const wrongRole = await submitDailyProgress({ actor: { ...actor, actorId: "ACT-COMPRAS", role: "procurement" }, reportDate: "2026-12-14", lines: [{ assignmentId: "MOL1", executedQuantity: 20, laborHours: 3 }], db: client });
    const wrongDay = await submitDailyProgress({ actor, reportDate: "2026-12-11", lines: [{ assignmentId: "MOL1", executedQuantity: 20, laborHours: 3 }], db: client });
    const negative = await submitDailyProgress({ actor, reportDate: "2026-12-14", lines: [{ assignmentId: "MOL1", executedQuantity: -1, laborHours: 3 }], db: client });
    assert.equal(wrongRole.status, 403);
    assert.equal(wrongDay.status, 422);
    assert.equal(negative.status, 422);
    const unchanged = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-14", client)).find((item) => item.workItemId === "P-MOL");
    assert.equal(unchanged.dailyExecutedQuantity, 0);
  } finally {
    await cleanup();
  }
});
