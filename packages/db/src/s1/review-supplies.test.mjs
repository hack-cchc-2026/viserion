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
const { reviewSupplyRestrictions } = await import("./review-supplies.ts");
const {
  CASO_CERO_WORK_ID,
  createDemoSession,
  getDemoSessionAccount,
  getCurrentWorksite,
  loadCasoCeroFromCsvDir,
  loadWorksite,
} = await import("../s0/index.ts");

function createTempDb() {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "leadway-s1-supplies-"));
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

test("dos ejecuciones de la misma revisión avisan una vez a Paula y Diego sin alterar stock", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { actorId: "ACT-ADMIN", role: "admin" }, client);
    assert.equal(loaded.ok, true);

    const first = await reviewSupplyRestrictions(CASO_CERO_WORK_ID, client);
    const second = await reviewSupplyRestrictions(CASO_CERO_WORK_ID, client);
    assert.deepEqual([first.outcome, first.notices, second.outcome, second.notices], ["revisado", 2, "revisado", 0]);

    const notices = await client.internalNotice.findMany({ orderBy: { workItemId: "asc" } });
    assert.deepEqual(notices.map(({ workItemId, kind, recipientId }) => [workItemId, kind, recipientId]), [
      ["P-CER", "sin_oc", "ACT-COMPRAS"],
      ["P-PIN", "sin_aviso_recepcion", "ACT-SUB-PIN"],
    ]);
    assert.equal(notices.some(({ workItemId, kind }) => workItemId === "P-PIN" && kind === "sin_oc"), false);

    const paulaSession = await createDemoSession("paula@leadway.test", "demo-paula-2026", undefined, client);
    assert.ok(paulaSession);
    const paula = await getDemoSessionAccount(paulaSession.id, client);
    assert.equal(paula?.actorId, notices.find(({ workItemId }) => workItemId === "P-CER")?.recipientId);

    const snapshot = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(snapshot.inventory.find(({ materialId }) => materialId === "MAT-CERAMICA")?.onHand, 0);
    assert.equal(snapshot.inventory.find(({ materialId }) => materialId === "MAT-PINTURA")?.onHand, 0);
  } finally {
    await cleanup();
  }
});

test("revisión pausada no crea avisos de compra ni de recepción", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { actorId: "ACT-ADMIN", role: "admin" }, client);
    assert.equal(loaded.ok, true);
    await client.work.update({ where: { workId: CASO_CERO_WORK_ID }, data: { agentPaused: true } });

    const result = await reviewSupplyRestrictions(CASO_CERO_WORK_ID, client);
    assert.deepEqual(result, { ok: true, status: 200, outcome: "en_pausa", notices: 0 });
    assert.equal(await client.internalNotice.count(), 0);
    assert.equal(await client.auditEventRecord.count({ where: { action: { startsWith: "avisar_" } } }), 0);
  } finally {
    await cleanup();
  }
});

test("aviso de llegada de P-PIN ya validado no se vuelve a solicitar y no modifica inventario", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { actorId: "ACT-ADMIN", role: "admin" }, client);
    assert.equal(loaded.ok, true);
    await client.internalNotice.create({
      data: {
        noticeId: `AV-aviso_recepcion_confirmado-${CASO_CERO_WORK_ID}-P-PIN-MAT-PINTURA-R1`,
        workId: CASO_CERO_WORK_ID,
        workItemId: "P-PIN",
        materialId: "MAT-PINTURA",
        kind: "aviso_recepcion_confirmado",
        revision: 1,
        recipientId: "ACT-BODEGA",
        recipientRole: "warehouse",
        body: "P-PIN: Diego confirma 80 litros para 2026-12-22 a las 08:00.",
      },
    });

    const result = await reviewSupplyRestrictions(CASO_CERO_WORK_ID, client);
    assert.equal(result.notices, 1);
    const paintNotices = await client.internalNotice.findMany({ where: { workItemId: "P-PIN" } });
    assert.deepEqual(paintNotices.map(({ kind, recipientId }) => [kind, recipientId]), [["aviso_recepcion_confirmado", "ACT-BODEGA"]]);
    const snapshot = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(snapshot.inventory.find(({ materialId }) => materialId === "MAT-PINTURA")?.onHand, 0);
  } finally {
    await cleanup();
  }
});

test("un cambio de revisión sin cambio en la restricción no repite el aviso; un cambio de cantidad sí avisa", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { actorId: "ACT-ADMIN", role: "admin" }, client);
    assert.equal(loaded.ok, true);
    assert.equal((await reviewSupplyRestrictions(CASO_CERO_WORK_ID, client)).notices, 2);

    // Una decisión de terreno sube la revisión de la obra sin tocar compras ni recepciones.
    await client.work.update({ where: { workId: CASO_CERO_WORK_ID }, data: { revision: { increment: 1 } } });
    const again = await reviewSupplyRestrictions(CASO_CERO_WORK_ID, client);
    assert.equal(again.notices, 0);
    assert.equal(await client.internalNotice.count({ where: { kind: { in: ["sin_oc", "sin_aviso_recepcion"] } } }), 2);
    assert.equal(await client.auditEventRecord.count({ where: { action: { in: ["avisar_sin_oc", "avisar_sin_aviso_recepcion"] } } }), 2);

    // Cambia la cantidad planificada de P-CER: es otra restricción y se avisa de nuevo.
    const block = await client.workAssignment.findFirst({ where: { workId: CASO_CERO_WORK_ID, workItemId: "P-CER" } });
    assert.ok(block);
    await client.workAssignment.update({
      where: { workId_assignmentId: { workId: CASO_CERO_WORK_ID, assignmentId: block.assignmentId } },
      data: { plannedQuantity: block.plannedQuantity + 10 },
    });
    const changed = await reviewSupplyRestrictions(CASO_CERO_WORK_ID, client);
    assert.equal(changed.notices, 1);
    assert.equal(await client.internalNotice.count({ where: { kind: "sin_oc" } }), 2);
  } finally {
    await cleanup();
  }
});
