import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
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

const { findRepoRoot } = await import("../database-url.ts");
const envFile = path.join(findRepoRoot(), ".env");
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const { prisma } = await import("../index.ts");
const {
  CASO_CERO_WORK_ID,
  getCurrentWorksite,
  listDemoAccounts,
  loadCasoCeroFromCsvDir,
  loadWorksite,
  seedDemoAccounts,
} = await import("./index.ts");

const forceReload = process.argv.includes("--force");

try {
  for (const supplier of [
    { supplierId: "ACT-PROV", supplierName: "Suministros Andinos", address: "Av. Obra 1043, Santiago", phone: "+56 9 5555 1043" },
    { supplierId: "ACT-PROV-PERF", supplierName: "Perfiles del Centro", address: "Camino Industrial 380, Santiago", phone: "+56 9 5555 1038" },
    { supplierId: "ACT-PROV-MOL", supplierName: "Molduras del Sur", address: "Ruta de Abastecimiento 200, Santiago", phone: "+56 9 5555 1050" },
  ]) {
    await prisma.supplier.upsert({
      where: { supplierId: supplier.supplierId },
      create: supplier,
      update: supplier,
    });
  }

  const existing = await getCurrentWorksite(CASO_CERO_WORK_ID, prisma);
  const csvSnapshot = loadCasoCeroFromCsvDir();
  for (const actor of csvSnapshot.actors.filter(({ role }) => role === "supplier")) {
    await prisma.supplier.upsert({
      where: { supplierId: actor.actorId },
      create: { supplierId: actor.actorId, supplierName: actor.organization },
      update: { supplierName: actor.organization },
    });
  }

  if (!existing || forceReload) {
    const res = await loadWorksite(
      csvSnapshot,
      { actorId: "ACT-ADMIN", role: "admin" },
      prisma,
    );
    if (!res.ok) {
      console.error("Error al cargar el caso cero:", res);
      process.exitCode = 1;
    } else {
      console.log(
        `Obra ${res.workId} cargada (plan v${res.planVersion}, rev ${res.revision}, origen ${res.source}).`,
      );
    }
  } else {
    const idsExistentes = new Set(existing.workItems.map(({ workItemId }) => workItemId));
    const faltanPartidas = csvSnapshot.workItems.some(({ workItemId }) => !idsExistentes.has(workItemId));
    const [avisos, compromisos, propuestas, decisiones, eventos] = await Promise.all([
      prisma.internalNotice.count({ where: { workId: existing.workId } }),
      prisma.deliveryCommitmentRecord.count({ where: { workId: existing.workId } }),
      prisma.alternativeProposalRecord.count({ where: { workId: existing.workId } }),
      prisma.decisionEventRecord.count({ where: { workId: existing.workId } }),
      prisma.auditEventRecord.findMany({ where: { workId: existing.workId }, select: { action: true } }),
    ]);
    const baseSinActividad = existing.revision === 1 && existing.planVersion === 1 &&
      avisos === 0 && compromisos === 0 && propuestas === 0 && decisiones === 0 &&
      eventos.every(({ action }) => action === "cargar_obra");

    if (faltanPartidas && baseSinActividad) {
      const res = await loadWorksite(csvSnapshot, { actorId: "ACT-ADMIN", role: "admin" }, prisma);
      if (!res.ok) {
        console.error("Error al completar la carga sintética:", res);
        process.exitCode = 1;
      } else {
        console.log(`Obra ${res.workId} sincronizada con CSV (plan v${res.planVersion}, rev ${res.revision}).`);
      }
    } else if (faltanPartidas) {
      console.log(`Obra ${existing.workId} conserva su estado operativo; no se aplicó la carga parcial del CSV. Usa --force para reiniciar explícitamente a v1.`);
    } else {
      console.log(`Obra ${existing.workId} ya contiene las partidas del caso cero (plan v${existing.planVersion}, rev ${existing.revision}).`);
    }

    await seedDemoAccounts(prisma);
  }

  const accounts = await listDemoAccounts(prisma);
  console.log(
    `Cuentas sintéticas disponibles (${accounts.length}): ${accounts
      .map((a) => `${a.email}(${a.role}${a.loginEnabled ? ",web" : ""})`)
      .join(", ")}`,
  );
} finally {
  await prisma.$disconnect();
}
