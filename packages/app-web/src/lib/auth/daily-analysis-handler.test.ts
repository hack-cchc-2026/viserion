import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { actorServicioAnalisisDiario, procesarAnalisisPreventivoDiario, projectReviewSync, synchronizeWorksite, revisarPreventivamente, type CorredorHerramientas } from "@reagenda/agent";
import { createPrismaClient } from "@reagenda/db";
import { CASO_CERO_WORK_ID, loadCasoCeroFromCsvDir, loadWorksite } from "@reagenda/db/s0";
import type { DailyPreventiveAnalysisResponse } from "@reagenda/db/contracts";
import { modeloFalso } from "../../../../agent/src/modelo-falso.ts";
import { canRunDailyAnalysis } from "./daily-analysis-admin.ts";
import { handleAdminDailyAnalysisRequest, handleDailyAnalysisRequest } from "./daily-analysis-handler.ts";

const post = (authorization: string | null, body: string) => new Request("http://localhost/api/internal/daily-analysis", {
  method: "POST",
  headers: { ...(authorization ? { authorization } : {}), "content-type": "application/json" },
  body,
});

test("rechaza credenciales ausentes o inválidas sin ejecutar el lote", async () => {
  let calls = 0;
  const runBatch = async () => { calls += 1; return { results: [] }; };
  const missing = await handleDailyAnalysisRequest(post(null, "{}"), { expectedToken: "token", runBatch });
  const invalid = await handleDailyAnalysisRequest(post("Bearer wrong", "{}"), { expectedToken: "token", runBatch });
  assert.equal(missing.status, 401);
  assert.equal(invalid.status, 401);
  assert.equal(calls, 0);
});

test("rechaza identidad enviada por el cliente y ejecuta un lote con credencial válida", async () => {
  let calls = 0;
  const runBatch = async () => { calls += 1; return { results: [{ workId: "OBRA-A", status: "completed" as const, ptabDispatch: "not_applicable" as const }] }; };
  const invalidBody = await handleDailyAnalysisRequest(post("Bearer token", '{"actorId":"ACT-ADMIN"}'), { expectedToken: "token", runBatch });
  assert.equal(invalidBody.status, 400);
  assert.equal(calls, 0);
  const valid = await handleDailyAnalysisRequest(post("Bearer token", "{}"), { expectedToken: "token", runBatch });
  assert.equal(valid.status, 200);
  assert.deepEqual(await valid.json(), { results: [{ workId: "OBRA-A", status: "completed", ptabDispatch: "not_applicable" }] });
  assert.equal(calls, 1);
});

const adminOrigin = "http://localhost:4820";
const admin = { actorId: "ACT-ADMIN", role: "admin" as const, workId: "OBRA-A", personaName: "Ana", roleLabel: "Administración" };
const adminPost = (body: string, origin: string | null = adminOrigin) =>
  new Request(`${adminOrigin}/api/admin/daily-analysis`, {
    method: "POST",
    headers: origin ? { origin } : undefined,
    body,
  });

const configureAdmin = (t: TestContext, actorIds: string) => {
  const keys = ["DAILY_ANALYSIS_ADMIN_ORIGIN", "DAILY_ANALYSIS_ADMIN_ACTOR_IDS"] as const;
  const previous = keys.map((key) => process.env[key]);
  t.after(() => {
    keys.forEach((key, index) => {
      const value = previous[index];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
  });
  process.env.DAILY_ANALYSIS_ADMIN_ORIGIN = adminOrigin;
  process.env.DAILY_ANALYSIS_ADMIN_ACTOR_IDS = actorIds;
};

test("la activación humana exige una sesión de administrador, permiso explícito y origen configurado", async (t) => {
  configureAdmin(t, " ACT-ADMIN , ACT-TERRENO ");
  const runBatch = t.mock.fn(async () => ({ results: [] }));
  const checks = [
    { account: null, origin: adminOrigin, status: 401 },
    { account: { ...admin, actorId: "ACT-TERRENO", role: "site_manager" as const }, origin: adminOrigin, status: 403 },
    { account: { ...admin, actorId: "OTRO-ADMIN" }, origin: adminOrigin, status: 403 },
    { account: admin, origin: "https://otro.example", status: 403 },
    { account: admin, origin: null, status: 403 },
  ];

  for (const { account, origin, status } of checks) {
    assert.equal((await handleAdminDailyAnalysisRequest(adminPost("{}", origin), account, runBatch)).status, status);
  }
  assert.equal(canRunDailyAnalysis(admin), true);
  assert.equal(runBatch.mock.callCount(), 0);

  process.env.DAILY_ANALYSIS_ADMIN_ACTOR_IDS = "";
  assert.equal(canRunDailyAnalysis(admin), false);
  assert.equal((await handleAdminDailyAnalysisRequest(adminPost("{}"), admin, runBatch)).status, 403);
  assert.equal(runBatch.mock.callCount(), 0);
});

test("la ruta humana valida un objeto vacío y devuelve solo los totales", async (t) => {
  configureAdmin(t, "ACT-ADMIN");
  const runBatch = t.mock.fn(async (): Promise<DailyPreventiveAnalysisResponse> => ({
    results: [
      { workId: "OBRA-A", status: "completed", ptabDispatch: "not_applicable" },
      { workId: "OBRA-B", status: "paused", ptabDispatch: "paused" },
      { workId: "OBRA-C", status: "failed", ptabDispatch: "failed" },
      { workId: "OBRA-D", status: "completed", ptabDispatch: "completed" },
    ],
  }));

  for (const body of ["", "null", "[]", '{"workId":"OBRA-A"}', '{"role":"admin"}']) {
    assert.equal((await handleAdminDailyAnalysisRequest(adminPost(body), admin, runBatch)).status, 400);
  }
  assert.equal(runBatch.mock.callCount(), 0);
  const response = await handleAdminDailyAnalysisRequest(adminPost("{}"), admin, runBatch);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { completed: 2, paused: 1, failed: 1 });
  assert.equal(runBatch.mock.callCount(), 1);
});

test("el lote bajo demanda y el tick coincidentes conservan avisos, consulta y plan en SQLite", { timeout: 10_000 }, async (t) => {
  configureAdmin(t, "ACT-ADMIN");
  const dir = mkdtempSync(join(tmpdir(), "leadway-lote-global-"));
  const databaseUrl = `file:${join(dir, "test.db")}`;
  const dbDir = fileURLToPath(new URL("../../../../db/", import.meta.url));
  const db = createPrismaClient(databaseUrl);
  t.after(async () => {
    await db.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  });
  execFileSync(join(dbDir, "node_modules/.bin/prisma"), ["db", "push"], {
    cwd: dbDir,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "pipe",
  });
  const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { ...admin, workId: CASO_CERO_WORK_ID }, db);
  assert.equal(loaded.ok, true, JSON.stringify(loaded));
  const base = await db.work.findUniqueOrThrow({ where: { workId: CASO_CERO_WORK_ID } });
  const requirement = await db.materialRequirement.findFirstOrThrow({
    where: { workId: base.workId, requirementId: "REQ-PTAB-PLANCHAS" },
  });
  const failedWork = "OBRA-A-FALLIDA";
  const pausedWork = "OBRA-B-PAUSADA";
  await db.work.create({ data: { ...base, workId: failedWork } });
  await db.materialRequirement.create({ data: { ...requirement, workId: failedWork } });
  await db.work.create({ data: { ...base, workId: pausedWork, agentPaused: true } });

  const model = modeloFalso().modelo;
  const bothRunning = Promise.withResolvers<void>();
  let reachedRunner = 0;
  const runner: CorredorHerramientas = async ({ ctx, herramientas }) => {
    reachedRunner += 1;
    if (reachedRunner === 2) bothRunning.resolve();
    await bothRunning.promise;
    ctx.canal = undefined;
    const consult = herramientas.contactar_proveedores.execute;
    assert.ok(consult);
    await consult({ lineId: "OC-1043-L1" }, { toolCallId: "consulta", messages: [], context: {} });
    return { textoFinal: "Consulta revisada.", iteraciones: 1 };
  };
  const runBatch = () => procesarAnalisisPreventivoDiario({
    db,
    modelo: model,
    consultar: async (workId) => {
      const sync = await synchronizeWorksite(db, workId);
      assert.notEqual(sync.status, "obra_no_encontrada");
      if (sync.status === "obra_no_encontrada") throw new Error("Obra ausente");
      return projectReviewSync(sync);
    },
    revisar: (workId) => revisarPreventivamente({ db, modelo: model, actor: actorServicioAnalisisDiario(workId), runner }),
  });
  const runAdmin = () => handleAdminDailyAnalysisRequest(adminPost("{}"), admin, runBatch);
  const runTick = () => handleDailyAnalysisRequest(post("Bearer token-sintetico", "{}"), {
    expectedToken: "token-sintetico",
    runBatch,
  });

  const [manual, tick] = await Promise.all([runAdmin(), runTick()]);
  assert.equal(reachedRunner, 2);
  assert.equal(manual.status, 200);
  assert.equal(tick.status, 200);
  assert.deepEqual(await manual.json(), { completed: 1, paused: 1, failed: 1 });
  assert.deepEqual(await tick.json(), { results: [
    { workId: failedWork, status: "failed", ptabDispatch: "failed" },
    { workId: pausedWork, status: "paused", ptabDispatch: "paused" },
    { workId: CASO_CERO_WORK_ID, status: "completed", ptabDispatch: "completed" },
  ] });
  assert.deepEqual(await (await runAdmin()).json(), { completed: 1, paused: 1, failed: 1 });
  assert.equal(reachedRunner, 2);
  assert.equal(await db.internalNotice.count({ where: { workId: CASO_CERO_WORK_ID } }), 3);
  assert.equal(await db.internalNotice.count({ where: { workId: pausedWork } }), 0);
  assert.equal(await db.auditEventRecord.count({ where: { action: "consultar_proveedor" } }), 1);
  assert.equal(await db.auditEventRecord.count({ where: { action: "sincronizar_partidas", workId: CASO_CERO_WORK_ID } }), 1, "el ciclo registra una sincronización idempotente por obra y versión");
  assert.equal(await db.decisionEventRecord.count(), 0);
  assert.equal(await db.work.count({ where: { planVersion: 1 } }), 3);
});
