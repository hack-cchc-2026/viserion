import { connection } from "next/server";
import { Suspense } from "react";

async function VersionValue() {
  await connection();
  return <>{process.env.APP_VERSION || "dev"}</>;
}

export function AppVersion() {
  return (
    <span className="lw-tabular self-end text-texto/60 sm:self-auto" title="Versión publicada">
      <Suspense fallback={null}>
        <VersionValue />
      </Suspense>
    </span>
  );
}
