import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPrismaClient, type PrismaClient } from "@reagenda/db";
import { loadCasoCeroFromCsvDir, loadWorksite } from "@reagenda/db/s0";
import { modeloFalso } from "../modelo-falso.ts";

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../db");

export const WORK_ID = "OBRA-CASO-CERO";
export const ana = { actorId: "ACT-ADMIN", role: "admin" as const, workId: WORK_ID };
export const carla = { actorId: "ACT-TERRENO", role: "site_manager" as const, workId: WORK_ID };
export const rosa = { actorId: "ACT-PROV", role: "supplier" as const, workId: WORK_ID };

const recordedSupplierReply = {
  tramos: [
    { quantity: 70, unit: "planchas", date: "2026-12-23", time: null, tentative: false },
    { quantity: 50, unit: "planchas", date: "2026-12-29", time: null, tentative: false },
  ],
  instruccionesAjenas: [],
};

export const recordedModel = () => modeloFalso({ salida: recordedSupplierReply }).modelo;

export const temporaryWorksite = async (t: { after: (fn: () => Promise<void>) => void }): Promise<PrismaClient> => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "leadway-backoffice-"));
  const url = `file:${path.join(dir, "test.db")}`;
  execFileSync(path.join(dbDir, "node_modules/.bin/prisma"), ["db", "push"], {
    cwd: dbDir,
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
  const db = createPrismaClient(url);
  t.after(async () => {
    await db.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  });
  assert.equal((await loadWorksite(loadCasoCeroFromCsvDir(), ana, db)).status, 200);
  return db;
};
