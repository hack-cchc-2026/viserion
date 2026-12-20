import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SessionHeader } from "@/components/access/SessionHeader";
import { SignOutButton } from "@/components/access/SignOutButton";
import { Button } from "@/components/ui/button";
import { requireSession } from "@/lib/auth/guards";
import { listAuthorizedWorksites } from "@/lib/auth/worksites";

async function WorksitesPageContent() {
  const account = await requireSession();
  const worksites = await listAuthorizedWorksites(account);
  if (worksites.length === 1) redirect(`/obras/${encodeURIComponent(worksites[0].workId)}`);

  return (
    <>
      <SessionHeader personName={account.personaName} roleLabel={account.roleLabel} actions={<SignOutButton />} />
      <main className="mx-auto w-full max-w-lg px-6 py-12">
        <h1 className="font-display text-2xl font-bold">Selecciona una obra</h1>
        {worksites.length > 0 ? (
          <ul className="mt-6 flex flex-col gap-4">
            {worksites.map((work) => (
              <li key={work.workId}>
                <section aria-labelledby={`work-${work.workId}`} className="rounded-2xl border border-texto/10 bg-superficie p-6">
                  <h2 id={`work-${work.workId}`} className="font-display text-lg font-bold">{work.workName}</h2>
                  <Button asChild className="mt-4 h-12">
                    <Link href={`/obras/${encodeURIComponent(work.workId)}`}>Abrir obra</Link>
                  </Button>
                </section>
              </li>
            ))}
          </ul>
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
