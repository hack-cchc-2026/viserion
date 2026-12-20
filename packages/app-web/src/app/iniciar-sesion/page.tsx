import { LoaderCircle } from "lucide-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CASO_CERO_WORK_NAME, getDemoSessionAccount } from "@reagenda/db/s0";
import { LeadwayHeader } from "@/components/LeadwayHeader";
import { DEMO_SESSION_COOKIE } from "@/lib/s0/actor-context";
import { LoginForm } from "./login-form";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sesion?: string | string[] }>;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-fondo text-texto">
      <LeadwayHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <section aria-labelledby="login-title" className="w-full rounded-2xl border border-texto/10 bg-superficie p-6 sm:p-8">
          <h1 id="login-title" className="font-display text-2xl font-bold tracking-tight">Iniciar sesión</h1>
          <p className="mt-2 text-sm text-texto/75">{CASO_CERO_WORK_NAME}</p>
          <Suspense fallback={<LoginFormFallback />}>
            <LoginFormWithSessionState searchParams={searchParams} />
          </Suspense>
        </section>
      </main>
    </div>
  );
}

async function LoginFormWithSessionState({
  searchParams,
}: {
  searchParams: Promise<{ sesion?: string | string[] }>;
}) {
  const [cookieStore, params] = await Promise.all([cookies(), searchParams]);
  const sessionId = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (await getDemoSessionAccount(sessionId)) redirect("/sesion");

  return <LoginForm sessionEnded={Boolean(sessionId) || params.sesion === "terminada"} />;
}

function LoginFormFallback() {
  return (
    <p role="status" className="mt-6 flex items-center gap-2 text-sm text-texto/75">
      <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden />
      Cargando acceso…
    </p>
  );
}
