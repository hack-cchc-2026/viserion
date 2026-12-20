import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createPrismaClient } from "@reagenda/db";
import { reviewSupplyRestrictions } from "@reagenda/db/s1";
import { CASO_CERO_WORK_ID, createDemoSession, getDemoSessionAccount, loadCasoCeroFromCsvDir, loadWorksite } from "@reagenda/db/s0";
import { buildAuditLog, construirConversacion } from "@reagenda/agent";
import { auditLogViewSchema } from "../contracts/admin.schemas.ts";
import { saveMessage } from "./save-message.ts";

const appPackageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../");
const dbPackageDir = path.resolve(appPackageDir, "../db");

function createTempDb() {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "leadway-chat-message-"));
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

async function loadActors(client: ReturnType<typeof createPrismaClient>) {
  const loaded = await loadWorksite(loadCasoCeroFromCsvDir(), { actorId: "ACT-ADMIN", role: "admin" }, client);
  assert.equal(loaded.ok, true);
  const diegoSession = await createDemoSession("diego@leadway.test", "demo-diego-2026", undefined, client);
  const martaSession = await createDemoSession("marta@leadway.test", "demo-marta-2026", undefined, client);
  const paulaSession = await createDemoSession("paula@leadway.test", "demo-paula-2026", undefined, client);
  assert.ok(diegoSession);
  assert.ok(martaSession);
  assert.ok(paulaSession);
  const diego = await getDemoSessionAccount(diegoSession.id, client);
  const marta = await getDemoSessionAccount(martaSession.id, client);
  const paula = await getDemoSessionAccount(paulaSession.id, client);
  assert.equal(diego?.actorId, "ACT-SUB-PIN");
  assert.equal(diego?.role, "subcontractor");
  assert.equal(marta?.actorId, "ACT-BODEGA");
  assert.equal(paula?.actorId, "ACT-COMPRAS");
  return { diego, marta, paula };
}

test("dos ejecuciones de la misma revisión dejan un aviso de P-CER visible para Paula", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const { marta, paula } = await loadActors(client);
    const first = await reviewSupplyRestrictions(CASO_CERO_WORK_ID, client);
    const second = await reviewSupplyRestrictions(CASO_CERO_WORK_ID, client);
    assert.equal(first.notices, 2);
    assert.equal(second.notices, 0);

    const paulaConversation = await construirConversacion({ db: client, workId: CASO_CERO_WORK_ID, viewerActorId: paula!.actorId });
    const martaConversation = await construirConversacion({ db: client, workId: CASO_CERO_WORK_ID, viewerActorId: marta!.actorId });
    const paulaNotices = paulaConversation?.entries.filter((entry) => entry.kind === "message" && entry.text.includes("P-CER: faltan OC propias")) ?? [];
    const martaNotices = martaConversation?.entries.filter((entry) => entry.kind === "message" && entry.text.includes("P-CER: faltan OC propias")) ?? [];
    assert.equal(paulaNotices.length, 1);
    assert.equal(martaNotices.length, 0);
    assert.equal(await client.internalNotice.count({ where: { workItemId: "P-PIN", kind: "sin_oc" } }), 0);
  } finally {
    await cleanup();
  }
});

test("Diego responde con su sesión; Marta ve una sola llegada válida y el stock no cambia", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const { diego, marta } = await loadActors(client);
    const text = "P-PIN: 80 litros de pintura el 2026-12-16 a las 08:00";
    const first = await saveMessage({ actor: diego!, text, db: client });
    const repeated = await saveMessage({ actor: diego!, text, db: client });
    assert.equal(first.ok, true);
    assert.equal(repeated.ok, true);

    const notice = await client.internalNotice.findMany({ where: { workItemId: "P-PIN" } });
    assert.equal(notice.length, 1);
    assert.equal(notice[0].recipientId, marta!.actorId);
    assert.equal(notice[0].kind, "aviso_recepcion_confirmado");
    assert.equal(await client.auditEventRecord.count({ where: { action: "avisar_recepcion_subcontratista" } }), 1);

    const martaConversation = await construirConversacion({ db: client, workId: CASO_CERO_WORK_ID, viewerActorId: marta!.actorId });
    const diegoConversation = await construirConversacion({ db: client, workId: CASO_CERO_WORK_ID, viewerActorId: diego!.actorId });
    const martaNotices = martaConversation?.entries.filter((entry) => entry.kind === "message" && entry.text.includes("P-PIN: Diego confirma")) ?? [];
    const diegoNotices = diegoConversation?.entries.filter((entry) => entry.kind === "message" && entry.text.includes("P-PIN: Diego confirma")) ?? [];
    assert.equal(martaNotices.length, 1);
    assert.equal(diegoNotices.length, 0);
    const stock = await client.inventoryRecord.findMany({ where: { workId: CASO_CERO_WORK_ID, materialId: "MAT-PINTURA" } });
    assert.equal(stock.reduce((total, row) => total + (row.onHand ?? 0), 0), 0);
  } finally {
    await cleanup();
  }
});

test("aviso incompleto pide la hora y no comunica una recepción a Marta", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const { diego, marta } = await loadActors(client);
    const result = await saveMessage({ actor: diego!, text: "P-PIN: 80 litros de pintura el 2026-12-16", db: client });
    assert.equal(result.ok, true);
    assert.equal(await client.internalNotice.count({ where: { kind: "aviso_recepcion_confirmado" } }), 0);
    const clarification = await client.auditEventRecord.findFirst({ where: { action: "solicitar_aclaracion_interna" } });
    assert.match(clarification?.summary ?? "", /hora/);
    assert.equal(await client.internalNotice.count({ where: { recipientId: marta!.actorId } }), 0);
    const stock = await client.inventoryRecord.findMany({ where: { workId: CASO_CERO_WORK_ID, materialId: "MAT-PINTURA" } });
    assert.equal(stock.reduce((total, row) => total + (row.onHand ?? 0), 0), 0);
  } finally {
    await cleanup();
  }
});

test("la pausa bloquea el mensaje y su posible aviso", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const { diego } = await loadActors(client);
    await client.work.update({ where: { workId: CASO_CERO_WORK_ID }, data: { agentPaused: true } });
    const result = await saveMessage({ actor: diego!, text: "P-PIN: 80 litros de pintura el 2026-12-16 a las 08:00", db: client });
    assert.deepEqual(result, { ok: false, status: 423, error: "El agente está en pausa; el chat está bloqueado." });
    assert.equal(await client.auditEventRecord.count({ where: { action: "mensaje_chat" } }), 0);
    assert.equal(await client.internalNotice.count(), 0);
  } finally {
    await cleanup();
  }
});

test("el mensaje de Luis queda en la auditoría dentro del contrato y solo él lo ve en su chat", async () => {
  const { client, cleanup } = createTempDb();
  try {
    await loadActors(client);
    const luis = { actorId: "ACT-SUB-TB", role: "subcontractor" as const, workId: CASO_CERO_WORK_ID };
    const saved = await saveMessage({ actor: luis, text: "Hola, ¿cómo va lo de las planchas?", db: client });
    assert.ok(saved.ok);
    const work = await client.work.findUniqueOrThrow({ where: { workId: CASO_CERO_WORK_ID }, select: { simulatedNow: true } });
    assert.equal(saved.entry.occurredAt.slice(0, 10), work.simulatedNow.slice(0, 10));

    const log = await buildAuditLog({ db: client, workId: CASO_CERO_WORK_ID, workItemId: "P-TAB" });
    assert.ok(log.ok);
    const parsed = auditLogViewSchema.safeParse(log.log);
    assert.ok(parsed.success, JSON.stringify(parsed.error?.issues.slice(0, 3)));

    const mensajes = async (viewerActorId: string) =>
      (await construirConversacion({ db: client, workId: CASO_CERO_WORK_ID, viewerActorId }))!.entries.filter(
        (e) => e.kind === "message" && e.text.includes("planchas?"),
      );
    assert.deepEqual((await mensajes("ACT-SUB-TB")).map((e) => e.kind === "message" && e.authorId), ["ACT-SUB-TB"]);
    assert.equal((await mensajes("ACT-TERRENO")).length, 0);
  } finally {
    await cleanup();
  }
});
