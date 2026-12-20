import { CircleCheck } from "lucide-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDemoSessionAccount } from "@reagenda/db/s0";
import { LeadwayHeader } from "@/components/LeadwayHeader";
import { DEMO_SESSION_COOKIE } from "@/lib/s0/actor-context";
import { signOut } from "../iniciar-sesion/actions";

export default async function SessionPage() {
  const account = await getDemoSessionAccount((await cookies()).get(DEMO_SESSION_COOKIE)?.value);
  if (!account) redirect("/iniciar-sesion?sesion=terminada");

  return (
    <div className="flex min-h-full flex-1 flex-col bg-fondo text-texto">
      <LeadwayHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-8">
        <section className="w-full rounded-2xl border border-texto/10 bg-superficie p-6 sm:p-8">
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
            <CircleCheck className="size-6 shrink-0 text-lw-green" aria-hidden />
            Sesión iniciada
          </h1>
          <p className="mt-2">{account.personaName} · {account.roleLabel}</p>
          <form action={signOut} className="mt-6">
            <button type="submit" className="h-12 w-full rounded-full border border-texto/50 text-sm font-medium hover:bg-fondo focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lw-teal">
              Cerrar sesión
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
