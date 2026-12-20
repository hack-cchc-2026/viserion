import { existsSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

const rootEnv = path.join(__dirname, "../../.env");
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  serverExternalPackages: ["@prisma/client", "better-sqlite3", "@prisma/adapter-better-sqlite3"],
  webpack(config, { isServer }) {
    if (isServer) {
      config.externals.push({ "better-sqlite3": "commonjs better-sqlite3" });
    }
    config.module.rules.push({
      test: /globals\.css$/,
      enforce: "pre",
      use: [{ loader: "@tailwindcss/turbopack" }],
    });
    return config;
  },
  turbopack: {
    root: path.join(__dirname, "../.."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
