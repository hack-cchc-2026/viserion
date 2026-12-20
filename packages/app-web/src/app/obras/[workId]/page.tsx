import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@reagenda/db";
import { SessionHeader } from "@/components/access/SessionHeader";
import { Button } from "@/components/ui/button";
import { readSession } from "@/lib/s0/session";
import { SignOutButton } from "../../iniciar-sesion/sign-out-button";
import { Suspense } from "react";

async function WorksitePageContent({ params }: { params: Promise<{ workId: string }> }) {
  const [{ account }, { workId }] = await Promise.all([readSession(), params]);
  if (!account) redirect("/iniciar-sesion?sesion=terminada");
  if (account.workId !== workId) notFound();

  const work = await prisma.work.findUnique({
    where: { workId },
    select: { workName: true },
  });
  if (!work) notFound();

  return (
    <>
      <SessionHeader personName={account.personaName} roleLabel={account.roleLabel} workName={work.workName} actions={<SignOutButton />} />
      <main className="mx-auto w-full max-w-lg px-6 py-12">
        <h1 className="font-display text-2xl font-bold">{work.workName}</h1>
        <Button asChild variant="outline" className="mt-6 h-12">
          <Link href="/obras">
            <ArrowLeft aria-hidden />
            Volver a obras
          </Link>
        </Button>
      </main>
    </>
  );
}

export default function WorksitePage({ params }: { params: Promise<{ workId: string }> }) {
  return (
    <Suspense>
      <WorksitePageContent params={params} />
    </Suspense>
  );
}
