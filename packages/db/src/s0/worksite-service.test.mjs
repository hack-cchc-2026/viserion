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
const { reviewPtabDispatch } = await import("../s1/index.ts");
const { evaluarObra } = await import("../../../engine/src/evaluar-obra.ts");
const {
  CASO_CERO_SIMULATED_NOW,
  CASO_CERO_WORK_ID,
  DEMO_ACCOUNTS_SEED,
  createDemoSession,
  getDemoSessionAccount,
  getCurrentWorksite,
  listDemoAccounts,
  listQuickLoginAccounts,
  loadCasoCeroFromCsvDir,
  loadWorksite,
  resetWorksite,
  revokeDemoSession,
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
    assert.equal(csvSnapshot.actors.length, 9);
    assert.equal(csvSnapshot.workItems.length, 4);
    assert.equal(csvSnapshot.plan.length, 10);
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
    assert.equal(persisted.simulatedNow, "2026-12-20T08:00:00-03:00");
    for (const orderId of ["OC-1044", "OC-1051"]) {
      assert.equal(persisted.purchaseOrderLines.find((line) => line.orderId === orderId)?.issuedAt, null);
    }
    assert.ok(persisted.plan.every(({ date }) => date > persisted.simulatedNow.slice(0, 10)));
    assert.deepEqual(persisted.plan.map((a) => a.assignmentId).sort(), [
      "CER-FRAGUE-1", "CER1", "MOL0", "MOL1", "PIN1", "TB-TORN-1", "TB1", "TB2", "TB3", "TB4",
    ]);
    assert.equal(persisted.requirements.find((item) => item.requirementId === "REQ-PTAB-PERFILES").technicalDescription, "Perfil galvanizado 60 × 38 × 0.85 mm");
    assert.equal(persisted.requirements.find((item) => item.requirementId === "REQ-PTAB-TORNILLOS").unit, "unidad");
    assert.equal(persisted.requirements.filter((item) => item.workItemId === "P-TAB").length, 3);
    assert.equal(persisted.requirements.filter((item) => item.workItemId === "P-CER").length, 2);
    assert.equal(persisted.inventory.find((i) => i.materialId === "MAT-PLANCHA-YC")?.onHand, 0);
    assert.equal(persisted.inventory.find((i) => i.materialId === "MAT-PERFIL-MET")?.onHand, 380);
    assert.equal(persisted.inventory.find((i) => i.materialId === "MAT-TORNILLO")?.onHand, 840);
    assert.equal(persisted.inventory.find((i) => i.materialId === "MAT-FRAGUE")?.onHand, 24);
    assert.equal(persisted.fronts.find((f) => f.frontId === "F-P4")?.released, true);
    assert.equal(persisted.fronts.find((f) => f.frontId === "F-P6")?.released, true);

    assert.equal((await loadWorksite(csvSnapshot, { actorId: "ACT-ADMIN", role: "admin" }, client)).ok, true);
    assert.equal(await client.materialRequirement.count({ where: { workId: CASO_CERO_WORK_ID } }), csvSnapshot.requirements.length);
    assert.equal(await client.workAssignment.count({ where: { workId: CASO_CERO_WORK_ID, isCandidate: false } }), csvSnapshot.plan.length);
  } finally {
    await cleanup();
  }
});

test("Plan 2.2: revisión persistida avisa una vez a terreno, respeta pausa y no mueve inventario", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { actorId: "ACT-ADMIN", role: "admin" }, client);
    assert.equal(loaded.ok, true);
    const first = await reviewPtabDispatch(CASO_CERO_WORK_ID, client);
    const second = await reviewPtabDispatch(CASO_CERO_WORK_ID, client);
    assert.equal(first.outcome, "aviso_registrado");
    assert.equal(second.outcome, "aviso_registrado");
    assert.equal(await client.internalNotice.count(), 1);
    const notice = await client.internalNotice.findFirst();
    assert.equal(notice.recipientId, "ACT-TERRENO");
  assert.match(notice.body, /P-TAB.*120 plancha.*OC-1043.*A1.*A2.*B1.*B2/);
    assert.equal(await client.auditEventRecord.count({ where: { action: "avisar_despacho_sin_confirmar" } }), 1);
    await client.work.update({ where: { workId: CASO_CERO_WORK_ID }, data: { agentPaused: true, revision: 2 } });
    assert.equal((await reviewPtabDispatch(CASO_CERO_WORK_ID, client)).outcome, "en_pausa");
    assert.equal(await client.internalNotice.count(), 1);
    const current = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(current.inventory.find((item) => item.materialId === "MAT-PLANCHA-YC").onHand, 0);
  } finally {
    await cleanup();
  }
});

test("S0 proyecta proveedor por línea sin perder líneas múltiples ni inventar proveedor", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { actorId: "ACT-ADMIN", role: "admin" }, client);
    assert.equal(loaded.ok, true);
    await client.supplier.create({ data: { supplierId: "ACT-PROV-ALT", supplierName: "Ferretería Alternativa" } });
    await client.purchaseOrderLine.createMany({
      data: [
        {
          workId: CASO_CERO_WORK_ID, lineKey: "OC-ALT-L1", orderId: "OC-ALT", orderStatus: "aprobada",
          lineId: "OC-ALT-L1", materialId: "MAT-PLANCHA-YC", unit: "plancha", supplierId: "ACT-PROV-ALT",
          executorId: "ACT-SUB-TB", deadlineOwnerId: "ACT-TERRENO", ordered: 10, received: 0,
          allocationsJson: JSON.stringify([{ requirementId: "REQ-PTAB-PLANCHAS", quantity: 10 }]),
        },
        {
          workId: CASO_CERO_WORK_ID, lineKey: "SIN_OC:MAT-PLANCHA-YC:test", orderId: null, orderStatus: "sin_oc",
          lineId: null, materialId: "MAT-PLANCHA-YC", unit: "plancha", supplierId: null,
          executorId: "ACT-SUB-TB", deadlineOwnerId: "ACT-TERRENO", ordered: 0, received: 0,
          allocationsJson: JSON.stringify([{ requirementId: "REQ-PTAB-PLANCHAS", quantity: 10 }]),
        },
      ],
    });

    const current = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    const lines = current.purchaseOrderLines.filter((line) =>
      line.allocations.some((allocation) => allocation.requirementId === "REQ-PTAB-PLANCHAS"));
    assert.equal(lines.length, 3);
    assert.deepEqual(lines.filter((line) => line.orderId !== null).map((line) => line.supplierName).sort(), [
      "Distribuidora Planchas Sur", "Ferretería Alternativa",
    ]);
    assert.equal(lines.find((line) => line.orderId === null).supplierName, null);
  } finally {
    await cleanup();
  }
});

test("S0 → S1: las cuatro partidas cargadas se evalúan sin convertir promesas en stock", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { actorId: "ACT-ADMIN", role: "admin" }, client);
    assert.equal(loaded.ok, true);
    const snapshot = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    const evaluations = evaluarObra({
      obra: snapshot,
      entregasPorRequerimiento: {
        "REQ-PTAB-PLANCHAS": [
          { disponibleDesde: "2026-12-24T00:00", cantidad: 70 },
          { disponibleDesde: "2026-12-30T00:00", cantidad: 50 },
        ],
      },
    });
    assert.deepEqual(evaluations.map((item) => [item.workItemId, item.totalShortageQuantity]), [
      ["P-CER", 60], ["P-MOL", 0], ["P-PIN", 80], ["P-TAB", 50],
    ]);
    assert.equal(evaluations.find((item) => item.workItemId === "P-CER").restrictions[0].type, "sin_oc");
    assert.equal(evaluations.find((item) => item.workItemId === "P-PIN").restrictions[0].type, "sin_aviso_recepcion");
    assert.equal(evaluations.find((item) => item.workItemId === "P-PIN").restrictions.some((item) => item.type === "sin_oc"), false);
    assert.equal(evaluations.find((item) => item.workItemId === "P-TAB").physicalStockOnHand, null);
    const ptabMaterials = evaluations.find((item) => item.workItemId === "P-TAB").materials;
    assert.deepEqual(ptabMaterials.map((item) => [item.requirementId, item.readiness]), [
      ["REQ-PTAB-PLANCHAS", "rojo"],
      ["REQ-PTAB-TORNILLOS", "verde"],
    ]);
    const pcerMaterials = evaluations.find((item) => item.workItemId === "P-CER").materials;
    assert.deepEqual(pcerMaterials.map((item) => [item.requirementId, item.readiness]), [
      ["REQ-PCER-CERAMICA", "rojo"],
      ["REQ-PCER-FRAGUE", "verde"],
    ]);
    assert.equal((await getCurrentWorksite(CASO_CERO_WORK_ID, client)).inventory.find((item) =>
      item.materialId === "MAT-PLANCHA-YC").onHand, 0);
  } finally {
    await cleanup();
  }
});

test("S1 separa incertidumbre y faltantes por material sin mezclar unidades", () => {
  const snapshot = loadCasoCeroFromCsvDir();
  snapshot.inventory.find((item) => item.materialId === "MAT-TORNILLO").onHand = null;
  const evaluations = evaluarObra({ obra: snapshot, entregasPorRequerimiento: {} });
  const ptab = evaluations.find((item) => item.workItemId === "P-TAB");
  assert.equal(ptab.materials.find((item) => item.requirementId === "REQ-PTAB-TORNILLOS").readiness, "por_verificar");
  assert.equal(ptab.materials.find((item) => item.requirementId === "REQ-PTAB-PLANCHAS").readiness, "rojo");
  assert.equal(ptab.readiness, "por_verificar");
  assert.equal(ptab.materials.find((item) => item.requirementId === "REQ-PTAB-TORNILLOS").totalShortageQuantity, 0);
});

test("S1 conserva estados proyectados y demanda simultánea en su material y unidad", () => {
  const projectedSnapshot = loadCasoCeroFromCsvDir();
  const projected = evaluarObra({
    obra: projectedSnapshot,
    entregasPorRequerimiento: {
      "REQ-PTAB-PLANCHAS": [{ disponibleDesde: "2026-12-24T00:00", cantidad: 120 }],
    },
  });
  const projectedPlates = projected.find((item) => item.workItemId === "P-TAB").materials
    .find((item) => item.requirementId === "REQ-PTAB-PLANCHAS");
  assert.equal(projectedPlates.readiness, "amarillo");
  assert.equal(projectedPlates.totalShortageQuantity, 0);
  assert.equal(projectedPlates.shortages.reduce((sum, block) => sum + block.coveredByProjection, 0), 120);

  const concurrentSnapshot = loadCasoCeroFromCsvDir();
  const firstBlock = concurrentSnapshot.plan.find((item) => item.assignmentId === "TB1");
  concurrentSnapshot.plan.push({ ...firstBlock, assignmentId: "TB1-SECOND", aliasId: "A1-B" });
  const concurrent = evaluarObra({ obra: concurrentSnapshot, entregasPorRequerimiento: {} });
  const concurrentPlates = concurrent.find((item) => item.workItemId === "P-TAB").materials
    .find((item) => item.requirementId === "REQ-PTAB-PLANCHAS");
  assert.equal(concurrentPlates.concurrentDemands[0].unit, "plancha");
  assert.ok(concurrentPlates.concurrentDemands[0].shortageQuantity > 0);
  assert.equal(concurrentPlates.concurrentDemands[0].allocationStatus, "pendiente_terreno");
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
    invalid.plan.find((assignment) => assignment.assignmentId === "TB1").workId = "OBRA-AJENA";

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

const adminActor = { actorId: "ACT-ADMIN", role: "admin" };
const paintNotice = {
  noticeId: "AVISO-DIEGO-PINTURA",
  workId: CASO_CERO_WORK_ID,
  workItemId: "P-PIN",
  materialId: "MAT-PINTURA",
  kind: "aviso_recepcion_confirmado",
  revision: 1,
  recipientId: "ACT-BODEGA",
  recipientRole: "warehouse",
  body: "Diego confirma 80 litros de pintura para el 22 de diciembre.",
};
const paintReceipt = {
  workId: CASO_CERO_WORK_ID,
  deliveryId: "GD-PINTURA-1",
  materialId: "MAT-PINTURA",
  unit: "litro",
  quantity: 25,
  date: "2026-12-22",
  time: "08:00",
  lineId: null,
  noticeId: paintNotice.noticeId,
};

test("OpenSpec 1.3: las guías parciales conservan su OC y la pintura su aviso confirmado", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const snapshot = loadCasoCeroFromCsvDir();
    assert.equal((await loadWorksite(snapshot, adminActor, client)).ok, true);
    await client.internalNotice.create({ data: paintNotice });
    const revision = structuredClone(snapshot);
    revision.revision = 2;
    revision.planVersion = 2;
    const profilesReceipt = revision.receipts.find(({ deliveryId }) => deliveryId === "GD-5521");
    profilesReceipt.quantity = 180;
    revision.receipts.push({ ...profilesReceipt, deliveryId: "GD-PERFILES-2", quantity: 200 }, paintReceipt);
    revision.inventory.find(({ materialId }) => materialId === paintReceipt.materialId).onHand = 25;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      assert.equal((await loadWorksite(revision, adminActor, client)).ok, true);
      const persisted = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
      const ownReceipts = persisted.receipts.filter(({ lineId }) => lineId === profilesReceipt.lineId);
      assert.deepEqual(ownReceipts.map(({ quantity }) => quantity).sort((a, b) => a - b), [180, 200]);
      assert.ok(ownReceipts.every(({ noticeId }) => noticeId === null));
      assert.deepEqual(persisted.receipts.find(({ deliveryId }) => deliveryId === paintReceipt.deliveryId), paintReceipt);
      assert.equal(persisted.inventory.find(({ materialId }) => materialId === paintReceipt.materialId).onHand, 25);
      assert.equal(await client.internalNotice.count({ where: { noticeId: paintNotice.noticeId } }), 1);
    }
  } finally {
    await cleanup();
  }
});

test("OpenSpec 1.3: un origen inválido o una unidad incompatible conserva la revisión y el inventario", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const snapshot = loadCasoCeroFromCsvDir();
    assert.equal((await loadWorksite(snapshot, adminActor, client)).ok, true);
    await client.internalNotice.create({ data: paintNotice });
    const prior = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    const invalidReceipts = [
      { ...paintReceipt, lineId: "OC-1038-L1" },
      { ...paintReceipt, noticeId: null },
      { ...paintReceipt, noticeId: "AVISO-INEXISTENTE" },
      { ...paintReceipt, materialId: "MAT-CERAMICA" },
      { ...paintReceipt, unit: "m2" },
      { ...snapshot.receipts[0], deliveryId: "GD-UNIDAD-INCORRECTA", unit: "litro" },
      snapshot.receipts[0],
    ];

    for (const receipt of invalidReceipts) {
      const incoming = {
        ...snapshot,
        revision: 2,
        planVersion: 2,
        receipts: [...snapshot.receipts, receipt],
      };
      const result = await loadWorksite(incoming, adminActor, client);
      assert.equal(result.status, 422, receipt.deliveryId);
      assert.ok(result.errors.some(({ rowRef }) => rowRef.includes(receipt.deliveryId)));
      assert.deepEqual(await getCurrentWorksite(CASO_CERO_WORK_ID, client), prior);
      assert.equal(await client.internalNotice.count({ where: { noticeId: paintNotice.noticeId } }), 1);
    }
  } finally {
    await cleanup();
  }
});

test("OpenSpec 1.3: stock desconocido y cero observado se conservan distintos en SQLite y S1", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const snapshot = loadCasoCeroFromCsvDir();
    snapshot.inventory.find(({ materialId }) => materialId === "MAT-PINTURA").onHand = null;
    assert.equal((await loadWorksite(snapshot, adminActor, client)).ok, true);
    const persisted = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    const evaluations = evaluarObra({ obra: persisted, entregasPorRequerimiento: {} });
    const paint = evaluations.find(({ workItemId }) => workItemId === "P-PIN");
    const ceramics = evaluations.find(({ workItemId }) => workItemId === "P-CER");
    assert.equal(paint.physicalStockOnHand, null);
    assert.equal(paint.readiness, "por_verificar");
    assert.ok(paint.restrictions.some(({ type }) => type === "dato_desconocido"));
    assert.equal(ceramics.physicalStockOnHand, null);
    assert.equal(ceramics.readiness, "rojo");
    assert.equal(ceramics.materials.find((item) => item.requirementId === "REQ-PCER-CERAMICA").readiness, "rojo");
  } finally {
    await cleanup();
  }
});

test("Plan 1.3: una carga posterior como v1 conserva la línea base original de P-TAB", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const actor = { actorId: "ACT-ADMIN", role: "admin" };
    const original = loadCasoCeroFromCsvDir();
    assert.equal((await loadWorksite(original, actor, client)).ok, true);

    const baseline = await client.worksiteBaseline.findUniqueOrThrow({
      where: { workId: CASO_CERO_WORK_ID },
    });
    const originalState = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    const laterSnapshot = structuredClone(original);
    laterSnapshot.revision = 2;
    laterSnapshot.simulatedNow = "2026-12-21T09:00:00-03:00";
    const changedInventory = laterSnapshot.inventory[0];
    changedInventory.onHand = 12;

    assert.equal((await loadWorksite(laterSnapshot, actor, client)).ok, true);
    const current = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(current?.planVersion, 1);
    assert.equal(current?.revision, 2);
    assert.equal(current?.simulatedNow, laterSnapshot.simulatedNow);
    const currentInventory = current?.inventory.find(({ materialId }) => materialId === changedInventory.materialId);
    assert.equal(currentInventory?.onHand, 12);
    const retainedBaseline = await client.worksiteBaseline.findUniqueOrThrow({
      where: { workId: CASO_CERO_WORK_ID },
    });
    assert.ok(retainedBaseline.snapshotJson === baseline.snapshotJson, "La línea base original debe conservarse");
    assert.deepEqual(retainedBaseline.savedAt, baseline.savedAt);

    const reset = await resetWorksite({ ...actor, workId: CASO_CERO_WORK_ID, reason: "Ensayo 1.3" }, client);
    assert.equal(reset.ok, true);
    assert.equal(reset.simulatedNow, CASO_CERO_SIMULATED_NOW);
    assert.deepEqual(await getCurrentWorksite(CASO_CERO_WORK_ID, client), originalState);
  } finally {
    await cleanup();
  }
});

test("Plan 1.3: el reinicio de P-TAB recupera la línea base si una carga previa la reemplazó", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const actor = { actorId: "ACT-ADMIN", role: "admin" };
    const original = loadCasoCeroFromCsvDir();
    assert.equal((await loadWorksite(original, actor, client)).ok, true);
    const originalState = await getCurrentWorksite(CASO_CERO_WORK_ID, client);

    const overwritten = structuredClone(original);
    overwritten.simulatedNow = "2026-12-21T09:00:00-03:00";
    overwritten.inventory[0].onHand = 12;
    await client.worksiteBaseline.update({
      where: { workId: CASO_CERO_WORK_ID },
      data: { snapshotJson: JSON.stringify(overwritten) },
    });

    const reset = await resetWorksite({ ...actor, workId: CASO_CERO_WORK_ID, reason: "Ensayo 1.3" }, client);
    assert.equal(reset.ok, true);
    assert.equal(reset.simulatedNow, CASO_CERO_SIMULATED_NOW);
    assert.deepEqual(await getCurrentWorksite(CASO_CERO_WORK_ID, client), originalState);
    const restoredBaseline = await client.worksiteBaseline.findUniqueOrThrow({
      where: { workId: CASO_CERO_WORK_ID },
    });
    assert.deepEqual(JSON.parse(restoredBaseline.snapshotJson), original);
  } finally {
    await cleanup();
  }
});

test("acceso por actor: carga repetida de 7 cuentas sin duplicados ni cambios de contraseña", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const firstSeed = await seedDemoAccounts(client);
    assert.equal(firstSeed.length, 7);
    assert.equal(DEMO_ACCOUNTS_SEED.length, 7);
    assert.equal(new Set(firstSeed.map(({ email }) => email)).size, 7);
    assert.ok(firstSeed.every(({ email }) => email.endsWith("@leadway.test")));

    // Simula la cuenta de S0 con el identificador anterior y una contraseña cambiada.
    await client.demoAccount.update({
      where: { email: "ana@leadway.test" },
      data: { email: "ana", password: "custom-password-preserved" },
    });

    const secondSeed = await seedDemoAccounts(client);
    assert.equal(secondSeed.length, 7);
    assert.deepEqual(secondSeed, firstSeed);

    const listed = await listDemoAccounts(client);
    assert.equal(listed.length, 7);
    assert.deepEqual(
      listed.filter((a) => a.loginEnabled).map((a) => a.actorId).sort(),
      ["ACT-ADMIN", "ACT-SUB-PIN", "ACT-SUB-TB", "ACT-TERRENO", "ACT-BODEGA", "ACT-COMPRAS"].sort(),
    );
    assert.equal("password" in listed[0], false);

    const anaRow = await client.demoAccount.findUnique({
      where: { email: "ana@leadway.test" },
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
      where: { email: "ana@leadway.test" },
    });
    const carlaAccount = await client.demoAccount.findUniqueOrThrow({
      where: { email: "carla@leadway.test" },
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
        original: "70 el miércoles 23 y 50 el martes 29",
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
    assert.equal(await client.demoAccount.count(), 7);
    assert.equal(await client.demoSession.count(), 2);
  } finally {
    await cleanup();
  }
});

test("Acceso demo: responsables del chat crean sesiones, proveedor no; el cierre invalida la sesión", async () => {
  const { client, cleanup } = createTempDb();
  try {
    await seedDemoAccounts(client);

    for (const seed of DEMO_ACCOUNTS_SEED) {
      const session = await createDemoSession(seed.email, seed.password, undefined, client);
      if (seed.loginEnabled) {
        assert.ok(session);
        assert.deepEqual(await getDemoSessionAccount(session.id, client), {
          actorId: seed.actorId,
          role: seed.role,
          workId: seed.workId,
          personaName: seed.personaName,
          roleLabel: seed.roleLabel,
        });

        await revokeDemoSession(session.id, client);
        await revokeDemoSession(session.id, client);
        assert.equal(await getDemoSessionAccount(session.id, client), null);
      } else {
        assert.equal(session, null);
      }
    }

    assert.equal(await createDemoSession("ana@leadway.test", "incorrecta", undefined, client), null);
    assert.equal(await createDemoSession("desconocido@leadway.test", "incorrecta", undefined, client), null);
    assert.equal(await client.demoSession.count(), DEMO_ACCOUNTS_SEED.filter((seed) => seed.loginEnabled).length);
  } finally {
    await cleanup();
  }
});

test("Acceso demo: renovar invalida la sesión anterior y una sesión vencida se rechaza", async () => {
  const { client, cleanup } = createTempDb();
  try {
    await seedDemoAccounts(client);
    const admin = DEMO_ACCOUNTS_SEED.find(({ role }) => role === "admin");
    assert.ok(admin);
    const first = await createDemoSession(admin.email, admin.password, undefined, client);
    assert.ok(first);
    const renewed = await createDemoSession(admin.email, admin.password, first.id, client);
    assert.ok(renewed);
    assert.notEqual(renewed.id, first.id);
    assert.equal(await getDemoSessionAccount(first.id, client), null);

    await client.demoSession.update({
      where: { id: renewed.id },
      data: { expiresAt: new Date(0) },
    });
    assert.equal(await getDemoSessionAccount(renewed.id, client), null);
  } finally {
    await cleanup();
  }
});

test("add-demo-quick-login 1.1: el acceso rápido lista solo cuentas con acceso web y sus credenciales válidas", async () => {
  const { client, cleanup } = createTempDb();
  try {
    await seedDemoAccounts(client);
    const options = await listQuickLoginAccounts(client);
    assert.deepEqual(
      options.map((o) => o.personaName.split(" ")[0]),
      ["Ana", "Carla", "Marta", "Paula", "Diego", "Luis"],
    );
    assert.ok(options.every((o) => o.email.endsWith("@leadway.test") && o.password && o.roleLabel && o.organization));
    assert.ok(!options.some((o) => o.email.startsWith("rosa")));
    for (const option of options) {
      assert.ok(await createDemoSession(option.email, option.password, undefined, client));
    }

    await client.demoAccount.update({ where: { email: "carla@leadway.test" }, data: { loginEnabled: false } });
    const afterDisable = await listQuickLoginAccounts(client);
    assert.ok(!afterDisable.some((o) => o.email === "carla@leadway.test"));
  } finally {
    await cleanup();
  }
});
