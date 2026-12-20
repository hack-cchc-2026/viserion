import { LoaderCircle } from "lucide-react";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CASO_CERO_WORK_NAME } from "@reagenda/db/s0";
import { WORKSITES_PATH } from "@/lib/auth/paths";
import { readQuickLoginAccounts } from "@/lib/auth/demo-login";
import { readSession } from "@/lib/auth/session";
import { LoginForm } from "./_components/LoginForm";

function Brand({ size, className }: { size: number; className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className ?? ""}`}>
      <Image src="/marca/leadway-isotipo-light-v1.svg" alt="" width={size} height={size} priority className="dark:hidden" />
      <Image src="/marca/leadway-isotipo-dark-v1.svg" alt="" width={size} height={size} priority className="hidden dark:block" />
      <span className="font-display font-extrabold tracking-tight">Leadway</span>
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sesion?: string | string[] }>;
}) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-fondo text-texto lg:grid lg:grid-cols-2">
      <aside className="relative hidden flex-col overflow-hidden bg-superficie p-14 lg:flex">
        <div aria-hidden className="absolute inset-x-0 top-0 h-3/5">
          <Image
            src="/ilustraciones/estructura-obra.webp"
            alt=""
            fill
            priority
            sizes="50vw"
            className="object-cover object-right-top dark:opacity-40 dark:invert dark:hue-rotate-180"
          />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-b from-transparent to-superficie" />
        </div>
        <Brand size={32} className="relative text-2xl" />
        <p className="relative mt-auto max-w-lg font-display text-5xl font-extrabold leading-tight tracking-tight">
          Que ninguna cuadrilla llegue a la obra <span className="text-lw-teal">y no tenga con qué trabajar.</span>
        </p>
        <p className="relative mt-4 max-w-lg text-lg leading-8 text-texto/75">
          Leadway revisa cada mañana si el material de cada partida llega a tiempo. Si algo falla, pregunta, calcula
          qué falta y propone otro trabajo. El jefe de terreno decide.
        </p>
      </aside>
      <main className="flex flex-1 flex-col px-6 pt-6 pb-4 sm:pt-10 sm:pb-6 lg:items-center lg:justify-center lg:p-14">
        <Brand size={28} className="text-lg lg:hidden" />
        <section aria-labelledby="login-title" className="mt-6 w-full sm:mt-8 lg:mt-0 lg:max-w-lg">
          <h1 id="login-title" className="font-display text-3xl font-extrabold tracking-tight">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-texto/75">{CASO_CERO_WORK_NAME}</p>
          <Suspense fallback={<LoginFormFallback />}>
            <LoginFormWithSessionState searchParams={searchParams} />
          </Suspense>
          <p className="mt-6 hidden text-center text-xs leading-5 text-texto/75 lg:block">
            Cuentas de demostración con datos sintéticos.
          </p>
        </section>
        <p className="mt-auto pt-6 text-xs leading-5 text-texto/75 lg:hidden">
          Cuentas de demostración con datos sintéticos.
        </p>
      </main>
    </div>
  );
}

async function LoginFormWithSessionState({
  searchParams,
}: {
  searchParams: Promise<{ sesion?: string | string[] }>;
}) {
  const [{ sessionId, account }, params, quickLogins] = await Promise.all([
    readSession(),
    searchParams,
    readQuickLoginAccounts(),
  ]);
  if (account) redirect(WORKSITES_PATH);

  return <LoginForm sessionEnded={Boolean(sessionId) || params.sesion === "terminada"} quickLogins={quickLogins} />;
}

function LoginFormFallback() {
  return (
    <p role="status" className="mt-6 flex items-center gap-2 text-sm text-texto/75">
      <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden />
      Cargando acceso…
    </p>
  );
}
