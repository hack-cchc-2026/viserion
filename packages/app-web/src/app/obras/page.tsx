import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@reagenda/db";
import { SessionHeader } from "@/components/access/SessionHeader";
import { Button } from "@/components/ui/button";
import { readSession } from "@/lib/s0/session";
import { SignOutButton } from "../iniciar-sesion/sign-out-button";
import { Suspense } from "react";

async function WorksitesPageContent() {
  const { account } = await readSession();
  if (!account) redirect("/iniciar-sesion?sesion=terminada");

  const work = await prisma.work.findUnique({
    where: { workId: account.workId },
    select: { workId: true, workName: true },
  });

  return (
    <>
      <SessionHeader personName={account.personaName} roleLabel={account.roleLabel} actions={<SignOutButton />} />
      <main className="mx-auto w-full max-w-lg px-6 py-12">
        <h1 className="font-display text-2xl font-bold">Selecciona una obra</h1>
        {work ? (
          <section aria-labelledby="work-title" className="mt-6 rounded-2xl border border-texto/10 bg-superficie p-6">
            <h2 id="work-title" className="font-display text-lg font-bold">{work.workName}</h2>
            <Button asChild className="mt-4 h-12">
              <Link href={`/obras/${encodeURIComponent(work.workId)}`}>Abrir obra</Link>
            </Button>
          </section>
        ) : (
          <p className="mt-6 rounded-2xl border border-texto/10 bg-superficie p-6">La obra de demostración todavía no está disponible.</p>
        )}
      </main>
    </>
  );
}

export default function WorksitesPage() {
  return (
    <Suspense>
      <WorksitesPageContent />
    </Suspense>
  );
}
