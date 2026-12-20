// Resuelve imports relativos sin extensión (.ts) del cliente generado por Prisma y de
// packages/db al correr pruebas con node --test. Mismo criterio que las pruebas de S0.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.(?:[cm]?[jt]s|json)$/.test(specifier) && context.parentURL?.startsWith("file:")) {
      const base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      for (const c of [`${base}.ts`, path.join(base, "index.ts")]) if (existsSync(c)) return { url: pathToFileURL(c).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
