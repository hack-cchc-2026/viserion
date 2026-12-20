import { ArrowLeft, MessageSquare } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@reagenda/db";
import { SessionHeader } from "@/components/access/SessionHeader";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/access/SignOutButton";
import { requireSession } from "@/lib/auth/guards";
import { Suspense } from "react";

async function WorksitePageContent({ params }: { params: Promise<{ workId: string }> }) {
  const [account, { workId }] = await Promise.all([requireSession(), params]);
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
        {account.role === "site_manager" && (
          <Button asChild className="mt-6 h-12 w-full">
            <Link href="/chat">
              <MessageSquare aria-hidden />
              Abrir chat
            </Link>
          </Button>
        )}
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
