import { CircleCheck } from "lucide-react";
import { SessionHeader } from "@/components/access/SessionHeader";
import { SignOutButton } from "@/components/access/SignOutButton";
import { requireSession } from "@/lib/auth/guards";
import { Suspense } from "react";

async function SessionPageContent() {
  const account = await requireSession();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-fondo text-texto">
      <SessionHeader personName={account.personaName} roleLabel={account.roleLabel} />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-6 py-12">
        <section aria-labelledby="session-title" className="w-full rounded-2xl border border-texto/10 bg-superficie p-6 sm:p-8">
          <h1 id="session-title" className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
            <CircleCheck className="size-6 shrink-0 text-lw-green" aria-hidden />
            Sesión iniciada
          </h1>
          <p className="mt-2">{account.personaName} · {account.roleLabel}</p>
          <div className="mt-6">
            <SignOutButton variant="full" />
          </div>
        </section>
      </main>
    </div>
  );
}

export default function SessionPage() {
  return (
    <Suspense>
      <SessionPageContent />
    </Suspense>
  );
}
