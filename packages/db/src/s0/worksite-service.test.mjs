import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

// Hook ligero de Node 26 para resolver imports relativos sin extensión (.ts)
// usados por Prisma 7 generado y packages/db en modo bundler.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !/\.(?:[cm]?[jt]s|json)$/.test(specifier) &&
      context.parentURL?.startsWith("file:")
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const tsCandidate = path.resolve(parentDir, `${specifier}.ts`);
      if (existsSync(tsCandidate)) {
        return { url: pathToFileURL(tsCandidate).href, shortCircuit: true };
      }
      const indexCandidate = path.resolve(parentDir, specifier, "index.ts");
      if (existsSync(indexCandidate)) {
        return { url: pathToFileURL(indexCandidate).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPackageDir = path.resolve(__dirname, "../..");

const { createPrismaClient } = await import("../index.ts");
const {
  CASO_CERO_SIMULATED_NOW,
  CASO_CERO_WORK_ID,
  DEMO_ACCOUNTS_SEED,
  getCurrentWorksite,
  listDemoAccounts,
  loadCasoCeroFromCsvDir,
  loadWorksite,
  resetWorksite,
  seedDemoAccounts,
} = await import("./index.ts");

function createTempDb() {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "leadway-s0-test-"));
  const dbPath = path.join(tmpDir, "test.db");
  const databaseUrl = `file:${dbPath}`;

  execFileSync(
    path.join(dbPackageDir, "node_modules/.bin/prisma"),
    ["db", "push"],
    {
      cwd: dbPackageDir,
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: "pipe",
    },
  );

  const client = createPrismaClient(databaseUrl);
  return {
    client,
    cleanup: async () => {
      await client.$disconnect();
      rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}

test("Plan 1.3 positivo: carga CSV sintético de P-TAB como versión 1 y reconstruye desde SQLite", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const csvSnapshot = loadCasoCeroFromCsvDir();
    assert.equal(csvSnapshot.workId, CASO_CERO_WORK_ID);
    assert.equal(csvSnapshot.actors.length, 6);
    assert.equal(csvSnapshot.plan.length, 4);
    assert.equal(csvSnapshot.candidateActivities.length, 2);

    const loadRes = await loadWorksite(
      csvSnapshot,
      { actorId: "ACT-ADMIN", role: "admin" },
      client,
    );
    assert.equal(loadRes.ok, true);
    if (!loadRes.ok) return;
    assert.equal(loadRes.planVersion, 1);
    assert.equal(loadRes.source, "csv_sintetico_erp");
    assert.equal(loadRes.observedAt, CASO_CERO_SIMULATED_NOW);

    const persisted = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.ok(persisted);
    assert.equal(persisted.planVersion, 1);
    assert.equal(persisted.plan.map((a) => a.assignmentId).join(","), "TB1,TB2,TB3,TB4");
    assert.equal(persisted.inventory.find((i) => i.materialId === "MAT-PLANCHA-YC")?.onHand, 0);
    assert.equal(persisted.inventory.find((i) => i.materialId === "MAT-PERFIL-MET")?.onHand, 380);
    assert.equal(persisted.fronts.find((f) => f.frontId === "F-P4")?.released, true);
    assert.equal(persisted.fronts.find((f) => f.frontId === "F-P6")?.released, true);
  } finally {
    await cleanup();
  }
});

test("Plan 1.3 bloqueo HU-1: rechaza fila de otra obra y conserva intacta la versión 1 previa", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const valid = loadCasoCeroFromCsvDir();
    const first = await loadWorksite(
      valid,
      { actorId: "ACT-ADMIN", role: "admin" },
      client,
    );
    assert.equal(first.ok, true);

    const invalid = structuredClone(valid);
    invalid.revision = 2;
    invalid.planVersion = 2;
    invalid.plan[0].workId = "OBRA-AJENA";

    const rejected = await loadWorksite(
      invalid,
      { actorId: "ACT-ADMIN", role: "admin" },
      client,
    );
    assert.equal(rejected.ok, false);
    if (rejected.ok) return;
    assert.equal(rejected.status, 422);
    assert.ok(rejected.errors?.some((e) => e.rowRef.includes("TB1")));

    const current = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(current?.planVersion, 1);
    assert.equal(current?.revision, 1);
  } finally {
    await cleanup();
  }
});

test("add-demo-role-login 1.1: carga repetida de 6 cuentas sin duplicados y sin sobrescribir contraseñas", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const firstSeed = await seedDemoAccounts(client);
    assert.equal(firstSeed.length, 6);
    assert.equal(DEMO_ACCOUNTS_SEED.length, 6);

    // Simula cambio de credencial en una cuenta existente
    await client.demoAccount.update({
      where: { username: "ana" },
      data: { password: "custom-password-preserved" },
    });

    const secondSeed = await seedDemoAccounts(client);
    assert.equal(secondSeed.length, 6);

    const listed = await listDemoAccounts(client);
    assert.equal(listed.length, 6);
    assert.deepEqual(
      listed.filter((a) => a.loginEnabled).map((a) => a.role).sort(),
      ["admin", "site_manager"],
    );
    assert.equal("password" in listed[0], false);

    const anaRow = await client.demoAccount.findUnique({
      where: { username: "ana" },
    });
    assert.equal(anaRow?.password, "custom-password-preserved");
  } finally {
    await cleanup();
  }
});

test("Plan 1.3 + add-demo-role-login 1.1: reinicio por admin restaura v1 y preserva cuentas y sesiones; proveedor es denegado", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const initial = loadCasoCeroFromCsvDir();
    await loadWorksite(initial, { actorId: "ACT-ADMIN", role: "admin" }, client);

    const anaAccount = await client.demoAccount.findUniqueOrThrow({
      where: { username: "ana" },
    });
    const carlaAccount = await client.demoAccount.findUniqueOrThrow({
      where: { username: "carla" },
    });

    await client.demoSession.createMany({
      data: [
        {
          id: "sess-ana-active",
          accountId: anaAccount.id,
          workId: CASO_CERO_WORK_ID,
          expiresAt: new Date(Date.now() + 3_600_000),
        },
        {
          id: "sess-carla-active",
          accountId: carlaAccount.id,
          workId: CASO_CERO_WORK_ID,
          expiresAt: new Date(Date.now() + 3_600_000),
        },
      ],
    });

    // Simula avance posterior de la demo: compromiso, propuesta, decisión, pausa y plan v2
    await client.work.update({
      where: { workId: CASO_CERO_WORK_ID },
      data: { planVersion: 2, revision: 3, agentPaused: true },
    });
    await client.deliveryCommitmentRecord.create({
      data: {
        eventId: "EVT-COMP-TEST",
        workId: CASO_CERO_WORK_ID,
        revision: 2,
        lineId: "OC-1043-L1",
        materialId: "MAT-PLANCHA-YC",
        supplierId: "ACT-PROV",
        original: "70 el miércoles 16 y 50 el lunes 21",
        tranchesJson: "[]",
        status: "confirmado",
        evidenceJson: "{}",
      },
    });

    // Bloqueo: proveedor intenta reiniciar -> denegado sin alterar nada
    const denied = await resetWorksite(
      {
        workId: CASO_CERO_WORK_ID,
        actorId: "ACT-PROV",
        role: "supplier",
        reason: "Intento no autorizado",
      },
      client,
    );
    assert.equal(denied.ok, false);
    if (!denied.ok) {
      assert.equal(denied.status, 403);
    }
    const stillMutated = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(stillMutated?.planVersion, 2);
    assert.equal(stillMutated?.control.agentPaused, true);
    assert.equal(
      await client.deliveryCommitmentRecord.count({ where: { workId: CASO_CERO_WORK_ID } }),
      1,
    );

    // Positivo: administrador reinicia -> restaura v1 y 0 compromisos, preservando cuentas y sesiones
    const resetRes = await resetWorksite(
      {
        workId: CASO_CERO_WORK_ID,
        actorId: "ACT-ADMIN",
        role: "admin",
        reason: "Reinicio para segunda corrida",
      },
      client,
    );
    assert.equal(resetRes.ok, true);
    if (!resetRes.ok) return;
    assert.equal(resetRes.planVersion, 1);
    assert.equal(resetRes.revision, 1);
    assert.equal(resetRes.simulatedNow, CASO_CERO_SIMULATED_NOW);

    const restored = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(restored?.planVersion, 1);
    assert.equal(restored?.control.agentPaused, false);
    assert.equal(
      await client.deliveryCommitmentRecord.count({ where: { workId: CASO_CERO_WORK_ID } }),
      0,
    );

    // Cuentas y sesiones intactas tras reinicio
    assert.equal(await client.demoAccount.count(), 6);
    assert.equal(await client.demoSession.count(), 2);
  } finally {
    await cleanup();
  }
});
