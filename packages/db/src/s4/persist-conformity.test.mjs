import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import baseline from "../contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import shortages from "../contracts/mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import { respondToConformity } from "../../../engine/src/conformity.ts";
import { proposeAlternative, reviewProposal } from "../../../engine/src/proposal-review.ts";
import { persistConfirmedConformity } from "./persist-conformity.ts";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if ((specifier.startsWith("./") || specifier.startsWith("../")) &&
        !/\.(?:[cm]?[jt]s|json)$/.test(specifier) && context.parentURL?.startsWith("file:")) {
      const base = resolve(dirname(fileURLToPath(context.parentURL)), specifier);
      const match = [`${base}.ts`, join(base, "index.ts")].find(existsSync);
      if (match) return { url: pathToFileURL(match).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { createPrismaClient } = await import("../index.ts");
const { getCurrentWorksite, loadWorksite } = await import("../s0/index.ts");
const packageDir = fileURLToPath(new URL("../../", import.meta.url));
const { workId } = baseline;
const terrain = { workId, actorId: "ACT-TERRENO" };
const subcontractor = { workId, actorId: "ACT-SUB-TB" };

async function prepare(t) {
  const temporary = mkdtempSync(join(tmpdir(), "leadway-s4-"));
  const databaseFile = join(temporary, "test.db");
  const databaseUrl = `file:${databaseFile}`;
  const db = createPrismaClient(databaseUrl);
  t.after(async () => {
    await db.$disconnect();
    rmSync(temporary, { recursive: true, force: true });
  });
  const sql = execFileSync(process.execPath, [
    "node_modules/prisma/build/index.js", "migrate", "diff", "--from-empty",
    "--to-schema", "prisma/schema.prisma", "--script",
  ], {
    cwd: packageDir, env: { ...process.env, DATABASE_URL: databaseUrl }, encoding: "utf8",
  });
  const setup = new DatabaseSync(databaseFile);
  try {
    setup.exec(sql);
  } finally {
    setup.close();
  }

  const initial = { ...baseline, revision: shortages.revision, evidence: { ...baseline.evidence, revision: shortages.revision } };
  const proposed = proposeAlternative(initial, shortages, "PROP-01");
  assert.ok(proposed);
  const corrected = reviewProposal(initial, shortages, proposed, terrain, {
    action: "corregir", frontId: "F-P4", eventId: "CORR-01",
    occurredAt: "2026-12-14T08:20:00-03:00", reason: "El piso 4 sigue ocupado.",
  });
  assert.ok(corrected.ok && corrected.replacement);
  const revision = corrected.snapshot.revision;
  const evaluation = { ...shortages, revision, evidence: { ...shortages.evidence, revision } };
  const approved = reviewProposal(corrected.snapshot, evaluation, corrected.replacement, terrain, {
    action: "aprobar", eventId: "APR-01",
    occurredAt: "2026-12-14T08:22:00-03:00", reason: "Apruebo el piso 6.",
  });
  assert.ok(approved.ok);
  assert.equal((await loadWorksite(approved.snapshot, { actorId: "ACT-ADMIN", role: "admin" }, db)).status, 200);
  const { proposalId, workItemId, status, recommendedFrontId, affectedAssignments, alternatives, reasons, evidence } = approved.proposal;
  await db.alternativeProposalRecord.create({
    data: { proposalId, workId, workItemId, revision, status, recommendedFrontId,
      affectedAssignmentsJson: JSON.stringify(affectedAssignments), alternativesJson: JSON.stringify(alternatives),
      reasonsJson: JSON.stringify(reasons), evidenceJson: JSON.stringify(evidence) },
  });
  const { contractVersion: _version, evidence: approvalEvidence, ...decision } = approved.decision;
  await db.decisionEventRecord.create({ data: { ...decision, evidenceJson: JSON.stringify(approvalEvidence) } });

  function confirm(eventId) {
    const result = respondToConformity(approved.snapshot, evaluation, approved.proposal, approved.decision, subcontractor, {
      action: "confirmar_cuadrilla", eventId,
      occurredAt: "2026-12-14T08:25:00-03:00", reason: "Confirmo disponibilidad.",
    });
    assert.ok(result.ok && result.outcome === "aplicada");
    return result;
  }
  return { db, proposalId, confirm };
}

test("OBS-OSCAR-1: dos confirmaciones de la misma propuesta guardan una sola versión", async (t) => {
  const { db, proposalId, confirm } = await prepare(t);
  const results = await Promise.all([
    persistConfirmedConformity(db, confirm("CONF-01")),
    persistConfirmedConformity(db, confirm("CONF-02")),
  ]);
  assert.deepEqual(results.sort(), ["aplicada", "conflicto"]);
  const current = await getCurrentWorksite(workId, db);
  assert.equal(current.planVersion, 2);
  assert.deepEqual(current.plan.filter((block) => block.frontId === "F-P6")
    .map((block) => block.assignmentId).sort(), ["TB3", "TB4"]);
  const stock = current.inventory.find((item) => item.materialId === "MAT-PERFIL-MET");
  assert.equal(stock.onHand, 380);
  assert.deepEqual(stock.reserved, [
    { assignmentId: "TB3", quantity: 100 }, { assignmentId: "TB4", quantity: 100 },
  ]);
  assert.equal(await db.decisionEventRecord.count({ where: { proposalId, action: "confirmar_cuadrilla" } }), 1);
  assert.equal(await db.auditEventRecord.count({ where: { proposalId, category: "plan" } }), 1);
  assert.equal((await db.alternativeProposalRecord.findUnique({ where: { proposalId } })).status, "aplicada");
});

test("una pausa entre evaluación y guardado revierte el cambio de estado de la propuesta", async (t) => {
  const { db, proposalId, confirm } = await prepare(t);
  const transition = confirm("CONF-01");
  await db.work.update({ where: { workId }, data: { agentPaused: true } });
  assert.equal(await persistConfirmedConformity(db, transition), "conflicto");
  const state = await getCurrentWorksite(workId, db);
  assert.equal(state.planVersion, 1);
  assert.ok(state.inventory.every((item) => item.reserved.length === 0));
  assert.equal((await db.alternativeProposalRecord.findUnique({ where: { proposalId } })).status, "espera_conformidad");
  assert.equal(await db.decisionEventRecord.count({ where: { proposalId, action: "confirmar_cuadrilla" } }), 0);
});
