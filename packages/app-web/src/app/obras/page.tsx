import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@reagenda/db";
import { getDemoSessionAccount } from "@reagenda/db/s0";
import { DEMO_SESSION_COOKIE } from "@/lib/s0/actor-context";

export default async function WorksitesPage() {
  const account = await getDemoSessionAccount((await cookies()).get(DEMO_SESSION_COOKIE)?.value);
  if (!account) redirect("/iniciar-sesion?sesion=terminada");

  const work = await prisma.work.findUnique({
    where: { workId: account.workId },
    select: { workId: true, workName: true },
  });

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-12">
      <h1 className="font-display text-2xl font-bold">Selecciona una obra</h1>
      <p className="mt-2 text-sm text-texto/75">{account.personaName} · {account.roleLabel}</p>
      {work ? (
        <section aria-label={work.workName} className="mt-6 rounded-2xl border border-texto/10 bg-superficie p-6">
          <h2 className="font-display text-lg font-bold">{work.workName}</h2>
          <Link href={`/obras/${encodeURIComponent(work.workId)}`} className="mt-4 inline-flex min-h-12 items-center rounded-full bg-texto px-4 text-sm font-medium text-fondo hover:bg-texto/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lw-teal">
            Abrir obra
          </Link>
        </section>
      ) : (
        <p className="mt-6 rounded-2xl border border-texto/10 bg-superficie p-6">La obra de demostración todavía no está disponible.</p>
      )}
    </main>
  );
}
