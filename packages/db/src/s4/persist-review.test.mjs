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
const engineDir = path.resolve(dbPackageDir, "../engine/src");

const { createPrismaClient } = await import("../index.ts");
const { casoCeroMocks } = await import("../contracts/index.ts");
const {
  CASO_CERO_WORK_ID,
  getCurrentWorksite,
  loadCasoCeroFromCsvDir,
  loadWorksite,
} = await import("../s0/index.ts");
const { persistConfirmedConformity, persistProposalReview } = await import(
  "./index.ts"
);
const { proposeAlternative, reviewProposal } = await import(
  pathToFileURL(path.join(engineDir, "proposal-review.ts")).href
);
const { respondToConformity } = await import(
  pathToFileURL(path.join(engineDir, "conformity.ts")).href
);

function createTempDb() {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "leadway-s4-review-"));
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

async function seedWithInitialProposal(client) {
  const base = loadCasoCeroFromCsvDir();
  const loaded = await loadWorksite(
    base,
    { actorId: "ACT-ADMIN", role: "admin" },
    client,
  );
  assert.equal(loaded.ok, true);

  // Simula revisión 2 tras compromiso de Rosa (70 mié 23, 50 mar 29 -> faltan 50 en TB3/TB4)
  await client.work.update({
    where: { workId: CASO_CERO_WORK_ID },
    data: { revision: 2 },
  });
  const snapshotRev2 = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
  assert.ok(snapshotRev2);

  const evalRev2 = {
    ...casoCeroMocks.faltantePorBloque,
    revision: 2,
    evidence: { ...casoCeroMocks.faltantePorBloque.evidence, revision: 2 },
  };
  const proposal = proposeAlternative(snapshotRev2, evalRev2, "PROP-P-TAB-R2");
  assert.ok(proposal);
  assert.equal(proposal.recommendedFrontId, "F-P4");

  await client.alternativeProposalRecord.create({
    data: {
      proposalId: proposal.proposalId,
      workId: proposal.workId,
      revision: proposal.revision,
      workItemId: proposal.workItemId,
      affectedAssignmentsJson: JSON.stringify(proposal.affectedAssignments),
      recommendedFrontId: proposal.recommendedFrontId,
      alternativesJson: JSON.stringify(proposal.alternatives),
      status: proposal.status,
      reasonsJson: JSON.stringify(proposal.reasons),
      evidenceJson: JSON.stringify(proposal.evidence),
    },
  });

  return { snapshotRev2, evalRev2, proposal };
}

test("Plan 3.2a + 3.3a en SQLite: Carla corrige piso 4 -> nace piso 6 (v1), aprueba (v1) y Luis confirma (v2)", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const { snapshotRev2, evalRev2, proposal } =
      await seedWithInitialProposal(client);

    // 1. Carla corrige piso 4 -> se invalida PROP-P-TAB-R2, F-P4 queda no liberado, nace reemplazo en F-P6 y plan sigue en v1
    const correction = reviewProposal(
      snapshotRev2,
      evalRev2,
      proposal,
      { actorId: "ACT-TERRENO", workId: CASO_CERO_WORK_ID },
      {
        action: "corregir",
        frontId: "F-P4",
        reason: "Faltan los eléctricos en el piso 4",
        eventId: "EVT-CORR-01",
        occurredAt: "2026-12-20T22:15:00-03:00",
      },
    );
    assert.equal(correction.ok, true);
    if (!correction.ok) return;
    assert.equal(correction.proposal.status, "invalidada");
    assert.equal(correction.replacement?.recommendedFrontId, "F-P6");
    assert.equal(correction.snapshot.planVersion, 1);

    const savedCorrection = await persistProposalReview(client, {
      ...correction,
      correctedFrontId: "F-P4",
    });
    assert.equal(savedCorrection, "guardada");

    const afterCorrection = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(afterCorrection?.planVersion, 1);
    assert.equal(afterCorrection?.revision, 3);
    assert.equal(
      afterCorrection?.fronts.find((f) => f.frontId === "F-P4")?.released,
      false,
    );

    // Reintento sobre la misma propuesta invalidada devuelve conflicto sin duplicar escrituras
    const duplicateCorrection = await persistProposalReview(client, {
      ...correction,
      correctedFrontId: "F-P4",
    });
    assert.equal(duplicateCorrection, "conflicto");

    // 2. Carla aprueba piso 6 -> espera_conformidad y plan SIGUE en v1
    const evalRev3 = {
      ...evalRev2,
      revision: 3,
      evidence: { ...evalRev2.evidence, revision: 3 },
    };
    const approval = reviewProposal(
      afterCorrection,
      evalRev3,
      correction.replacement,
      { actorId: "ACT-TERRENO", workId: CASO_CERO_WORK_ID },
      {
        action: "aprobar",
        reason: "Apruebo estructura del piso 6",
        eventId: "EVT-APROB-01",
        occurredAt: "2026-12-20T22:16:00-03:00",
      },
    );
    assert.equal(approval.ok, true);
    if (!approval.ok) return;
    assert.equal(approval.proposal.status, "espera_conformidad");
    assert.equal(approval.snapshot.planVersion, 1);

    const savedApproval = await persistProposalReview(client, approval);
    assert.equal(savedApproval, "guardada");

    const afterApproval = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(afterApproval?.planVersion, 1);

    // 3. Luis confirma su cuadrilla -> nace plan v2 con TB3/TB4 en F-P6 y 200 perfiles reservados
    const confirmed = respondToConformity(
      afterApproval,
      evalRev3,
      approval.proposal,
      approval.decision,
      { actorId: "ACT-SUB-TB", workId: CASO_CERO_WORK_ID },
      {
        action: "confirmar_cuadrilla",
        reason: "Confirmo disponibilidad de la cuadrilla TB",
        eventId: "EVT-CONF-01",
        occurredAt: "2026-12-20T22:17:00-03:00",
      },
    );
    assert.equal(confirmed.ok, true);
    if (!confirmed.ok) return;

    const savedConfirm = await persistConfirmedConformity(client, confirmed);
    assert.equal(savedConfirm, "aplicada");

    const v2 = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(v2?.planVersion, 2);
    assert.equal(
      v2?.plan.find((b) => b.assignmentId === "TB3")?.frontId,
      "F-P6",
    );
    assert.equal(
      v2?.plan.find((b) => b.assignmentId === "TB4")?.frontId,
      "F-P6",
    );
    const perfiles = v2?.inventory.find(
      (i) => i.materialId === "MAT-PERFIL-MET",
    );
    const reservedTotal =
      perfiles?.reserved.reduce((sum, r) => sum + r.quantity, 0) ?? 0;
    assert.equal(reservedTotal, 200);
  } finally {
    await cleanup();
  }
});

test("Plan 3.2a bloqueos en SQLite: rechazo conserva v1 y pausa bloquea persistencia", async () => {
  const { client, cleanup } = createTempDb();
  try {
    const { snapshotRev2, evalRev2, proposal } =
      await seedWithInitialProposal(client);

    // Bloqueo: si la obra entra en pausa antes de guardar, persistProposalReview devuelve conflicto
    const rejection = reviewProposal(
      snapshotRev2,
      evalRev2,
      proposal,
      { actorId: "ACT-TERRENO", workId: CASO_CERO_WORK_ID },
      {
        action: "rechazar",
        reason: "Mantener plan actual",
        eventId: "EVT-RECH-01",
        occurredAt: "2026-12-20T22:18:00-03:00",
      },
    );
    assert.equal(rejection.ok, true);
    if (!rejection.ok) return;

    await client.work.update({
      where: { workId: CASO_CERO_WORK_ID },
      data: { agentPaused: true },
    });
    const blocked = await persistProposalReview(client, rejection);
    assert.equal(blocked, "conflicto");

    // Al reanudar, el rechazo sí se guarda y el plan sigue en v1
    await client.work.update({
      where: { workId: CASO_CERO_WORK_ID },
      data: { agentPaused: false },
    });
    const saved = await persistProposalReview(client, rejection);
    assert.equal(saved, "guardada");

    const row = await client.alternativeProposalRecord.findUnique({
      where: { proposalId: proposal.proposalId },
    });
    assert.equal(row?.status, "rechazada");
    const current = await getCurrentWorksite(CASO_CERO_WORK_ID, client);
    assert.equal(current?.planVersion, 1);
  } finally {
    await cleanup();
  }
});
