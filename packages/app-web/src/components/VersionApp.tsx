import { connection } from "next/server";
import { Suspense } from "react";

async function Version() {
  await connection();
  return <>{process.env.APP_VERSION || "dev"}</>;
}

export function VersionApp() {
  return (
    <span className="lw-tabular self-end text-texto/60 sm:self-auto" title="Versión publicada">
      <Suspense fallback={null}>
        <Version />
      </Suspense>
    </span>
  );
}
