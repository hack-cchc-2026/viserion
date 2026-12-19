import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "prisma/config";
import { findRepoRoot, resolveDatabaseUrl } from "./src/database-url";

const envFile = path.join(findRepoRoot(), ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const url = resolveDatabaseUrl();
mkdirSync(path.dirname(url.slice("file:".length)), { recursive: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url },
});
