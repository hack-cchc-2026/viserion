import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@reagenda/db";
import { getDemoSessionAccount } from "@reagenda/db/s0";
import { DEMO_SESSION_COOKIE } from "@/lib/s0/actor-context";

export default async function WorksitePage({ params }: { params: Promise<{ workId: string }> }) {
  const [cookieStore, { workId }] = await Promise.all([cookies(), params]);
  const account = await getDemoSessionAccount(cookieStore.get(DEMO_SESSION_COOKIE)?.value);
  if (!account) redirect("/iniciar-sesion?sesion=terminada");
  if (account.workId !== workId) notFound();

  const work = await prisma.work.findUnique({
    where: { workId },
    select: { workName: true },
  });
  if (!work) notFound();

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-12">
      <h1 className="font-display text-2xl font-bold">{work.workName}</h1>
      <p className="mt-2 text-sm text-texto/75">{account.personaName} · {account.roleLabel}</p>
      <Link href="/obras" className="mt-6 inline-flex min-h-12 items-center rounded-full border border-texto/15 px-4 text-sm font-medium hover:bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lw-teal">
        Volver a obras
      </Link>
    </main>
  );
}
