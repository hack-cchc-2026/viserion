import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CASO_CERO_WORK_NAME, getDemoSessionAccount } from "@reagenda/db/s0";
import { LeadwayHeader } from "@/components/LeadwayHeader";
import { DEMO_SESSION_COOKIE } from "@/lib/s0/actor-context";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sesion?: string | string[] }>;
}) {
  const [cookieStore, params] = await Promise.all([cookies(), searchParams]);
  const sessionId = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
  if (await getDemoSessionAccount(sessionId)) redirect("/sesion");

  return (
    <div className="flex min-h-full flex-1 flex-col bg-fondo text-texto">
      <LeadwayHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <section aria-labelledby="login-title" className="w-full rounded-2xl border border-texto/10 bg-superficie p-6 sm:p-8">
          <h1 id="login-title" className="font-display text-2xl font-bold tracking-tight">Iniciar sesión</h1>
          <p className="mt-2 text-sm text-texto/75">{CASO_CERO_WORK_NAME}</p>
          <LoginForm sessionEnded={Boolean(sessionId) || params.sesion === "terminada"} />
        </section>
      </main>
    </div>
  );
}
