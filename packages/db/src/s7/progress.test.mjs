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
const { getDailyProgressSummaries, reviewDailyProgressDeadline, submitDailyProgress } = await import("./index.ts");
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
    assert.equal((await submitDailyProgress({ actor, reportDate: "2026-12-21", lines: [{ assignmentId: "MOL0", executedQuantity: 100, laborHours: 10 }], db: client })).ok, true);
    const currentPart = { actor, reportDate: "2026-12-22", lines: [{ assignmentId: "MOL1", executedQuantity: 30, laborHours: 5 }], db: client };
    const first = await submitDailyProgress(currentPart);
    const repeated = await submitDailyProgress(currentPart);
    assert.equal(first.ok, true);
    assert.equal(repeated.ok, true);

    const summary = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-22", client)).find((item) => item.workItemId === "P-MOL");
    assert.deepEqual({
      total: summary.totalQuantity,
      progress: summary.progress,
      plannedToDate: summary.plannedToDate,
      plannedProgress: summary.plannedProgress,
      deviation: summary.deviation,
      executed: summary.executedQuantity,
      todayPlanned: summary.dailyPlannedQuantity,
      todayExecuted: summary.dailyExecutedQuantity,
      todayRemaining: summary.dailyRemainingQuantity,
      totalRemaining: summary.remainingTotalQuantity,
      expectedConsumptionRemaining: summary.expectedConsumptionRemaining,
      lastReportDate: summary.lastReportDate,
    }, {
      total: 200,
      progress: 65,
      plannedToDate: 140,
      plannedProgress: 70,
      deviation: -10,
      executed: 130,
      todayPlanned: 40,
      todayExecuted: 30,
      todayRemaining: 10,
      totalRemaining: 70,
      expectedConsumptionRemaining: 70,
      lastReportDate: "2026-12-22",
    });
    assert.equal(await client.dailyProgressReport.count({ where: { workId: CASO_CERO_WORK_ID } }), 2);
    assert.equal(await client.dailyProgressEntry.count({ where: { workId: CASO_CERO_WORK_ID } }), 2);
    const auditEvents = await client.auditEventRecord.findMany({
      where: { workId: CASO_CERO_WORK_ID, action: "registrar_parte_diario", workItemId: "P-MOL" },
    });
    assert.equal(auditEvents.length, 2);
    for (const evt of auditEvents) {
      assert.equal(evt.category, "control");
      const ev = JSON.parse(evt.evidenceJson);
      assert.equal(ev.workId, CASO_CERO_WORK_ID);
      assert.equal(ev.reportedBy, "ACT-TERRENO");
      assert.equal(ev.verificationStatus, "verificado");
      assert.ok(ev.observedAt && ev.receivedAt && ev.sourceRecordId);
    }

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
    const absent = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-22", client)).find((item) => item.workItemId === "P-MOL");
    assert.equal(absent.progress, null);
    assert.equal(absent.dailyExecutedQuantity, null);
    assert.equal(absent.reportedForDate, false);

    assert.equal((await submitDailyProgress({ actor, reportDate: "2026-12-22", lines: [{ assignmentId: "MOL1", executedQuantity: 0, laborHours: 0 }], db: client })).ok, true);
    const zero = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-22", client)).find((item) => item.workItemId === "P-MOL");
    assert.equal(zero.progress, 0);
    assert.equal(zero.dailyExecutedQuantity, 0);
    assert.equal(zero.dailyRemainingQuantity, 40);
    assert.equal(zero.reportedForDate, true);

    const wrongRole = await submitDailyProgress({ actor: { ...actor, actorId: "ACT-COMPRAS", role: "procurement" }, reportDate: "2026-12-22", lines: [{ assignmentId: "MOL1", executedQuantity: 20, laborHours: 3 }], db: client });
    const wrongDay = await submitDailyProgress({ actor, reportDate: "2026-12-21", lines: [{ assignmentId: "MOL1", executedQuantity: 20, laborHours: 3 }], db: client });
    const negative = await submitDailyProgress({ actor, reportDate: "2026-12-22", lines: [{ assignmentId: "MOL1", executedQuantity: -1, laborHours: 3 }], db: client });
    assert.equal(wrongRole.status, 403);
    assert.equal(wrongDay.status, 422);
    assert.equal(negative.status, 422);
    const unchanged = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-22", client)).find((item) => item.workItemId === "P-MOL");
    assert.equal(unchanged.dailyExecutedQuantity, 0);
  } finally {
    await cleanup();
  }
});

test("HU-12: recuerda una sola vez tras el cierre sin parte, conserva avance desconocido y respeta cero informado y pausa", async () => {
  const { client, cleanup } = createTempDb();
  try {
    await seed(client);
    const afterDeadline = "2026-12-22T18:05:00-03:00";

    // Antes del plazo (08:00): no envía recordatorio.
    const early = await reviewDailyProgressDeadline({ workId: CASO_CERO_WORK_ID, db: client });
    assert.equal(early.ok, true);
    assert.equal(early.outcome, "antes_del_plazo");
    assert.equal(await client.internalNotice.count({ where: { kind: "recordatorio_parte_diario" } }), 0);

    // En pausa tras el plazo: no envía recordatorio y registra bloqueo en auditoría (RN18).
    await client.work.update({ where: { workId: CASO_CERO_WORK_ID }, data: { agentPaused: true } });
    const paused = await reviewDailyProgressDeadline({ workId: CASO_CERO_WORK_ID, now: afterDeadline, db: client });
    assert.equal(paused.ok, true);
    assert.equal(paused.outcome, "en_pausa");
    assert.equal(await client.internalNotice.count({ where: { kind: "recordatorio_parte_diario" } }), 0);
    const pauseAudit = await client.auditEventRecord.findFirst({
      where: { workId: CASO_CERO_WORK_ID, action: "recordatorio_parte_bloqueado_pausa" },
    });
    assert.ok(pauseAudit, "debe registrar el bloqueo por pausa en AuditEventRecord");
    assert.equal(pauseAudit.category, "control");
    await client.work.update({ where: { workId: CASO_CERO_WORK_ID }, data: { agentPaused: false } });

    // Dos revisiones tras las 18:00 sin parte: un solo recordatorio para Carla y avance sigue desconocido (null).
    const first = await reviewDailyProgressDeadline({ workId: CASO_CERO_WORK_ID, now: afterDeadline, db: client });
    const second = await reviewDailyProgressDeadline({ workId: CASO_CERO_WORK_ID, now: "2026-12-22T18:30:00-03:00", db: client });
    assert.equal(first.ok && first.outcome, "recordatorio_registrado");
    assert.equal(second.ok && second.outcome, "ya_registrado");
    const notices = await client.internalNotice.findMany({ where: { kind: "recordatorio_parte_diario" } });
    assert.equal(notices.length, 1);
    assert.equal(notices[0].recipientId, "ACT-TERRENO");
    assert.equal(notices[0].recipientRole, "site_manager");

    const stillUnknown = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-22", client)).find((item) => item.workItemId === "P-MOL");
    assert.equal(stillUnknown.dailyExecutedQuantity, null);
    assert.equal(stillUnknown.progress, null);
    assert.equal(stillUnknown.reportedForDate, false);

    // Cero informado explícito en una jornada sin recordatorio previo: no recuerda y muestra 0 observado.
    await client.internalNotice.deleteMany({ where: { kind: "recordatorio_parte_diario" } });
    const actor = { actorId: "ACT-TERRENO", role: "site_manager", workId: CASO_CERO_WORK_ID };
    assert.equal(
      (await submitDailyProgress({ actor, reportDate: "2026-12-22", lines: [{ assignmentId: "MOL1", executedQuantity: 0, laborHours: 0 }], db: client })).ok,
      true,
    );
    const withZero = await reviewDailyProgressDeadline({ workId: CASO_CERO_WORK_ID, now: afterDeadline, db: client });
    assert.equal(withZero.ok && withZero.outcome, "parte_registrado");
    assert.equal(await client.internalNotice.count({ where: { kind: "recordatorio_parte_diario" } }), 0);
    const observedZero = (await getDailyProgressSummaries(CASO_CERO_WORK_ID, "2026-12-22", client)).find((item) => item.workItemId === "P-MOL");
    assert.equal(observedZero.dailyExecutedQuantity, 0);
    assert.equal(observedZero.reportedForDate, true);
  } finally {
    await cleanup();
  }
});
