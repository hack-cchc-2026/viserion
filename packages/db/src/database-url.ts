import { existsSync } from "node:fs";
import path from "node:path";

// Las rutas "file:" relativas se resuelven desde la raíz del monorepo,
// para que Prisma CLI (packages/db) y Next (packages/app-web) usen el mismo archivo.
export function findRepoRoot(from = process.cwd()): string {
  let dir = path.resolve(/*turbopackIgnore: true*/ from);
  while (!existsSync(path.join(/*turbopackIgnore: true*/ dir, "pnpm-workspace.yaml"))) {
    const parent = path.dirname(dir);
    if (parent === dir) return path.resolve(/*turbopackIgnore: true*/ from);
    dir = parent;
  }
  return dir;
}

export function resolveDatabaseUrl(url = process.env.DATABASE_URL ?? "file:./data/reagenda.db"): string {
  if (!url.startsWith("file:")) return url;
  const file = url.slice("file:".length);
  return path.isAbsolute(file) ? url : `file:${path.join(/*turbopackIgnore: true*/ findRepoRoot(), file)}`;
}
