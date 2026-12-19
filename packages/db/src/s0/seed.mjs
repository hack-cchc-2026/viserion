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
  const existing = await getCurrentWorksite(CASO_CERO_WORK_ID, prisma);

  if (!existing || forceReload) {
    const snapshot = loadCasoCeroFromCsvDir();
    const res = await loadWorksite(
      snapshot,
      { actorId: "ACT-ADMIN", role: "admin" },
      prisma,
    );
    if (!res.ok) {
      console.error("Error al cargar P-TAB:", res);
      process.exitCode = 1;
    } else {
      console.log(
        `Obra ${res.workId} cargada (plan v${res.planVersion}, rev ${res.revision}, origen ${res.source}).`,
      );
    }
  } else {
    await seedDemoAccounts(prisma);
    console.log(
      `Obra ${existing.workId} ya existe (plan v${existing.planVersion}, rev ${existing.revision}). Cuentas demo verificadas sin sobrescribir datos (usa --force para recargar v1).`,
    );
  }

  const accounts = await listDemoAccounts(prisma);
  console.log(
    `Cuentas sintéticas disponibles (${accounts.length}): ${accounts
      .map((a) => `${a.username}(${a.role}${a.loginEnabled ? ",web" : ""})`)
      .join(", ")}`,
  );
} finally {
  await prisma.$disconnect();
}
