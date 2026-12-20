import { ArrowLeft, MessageSquare } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { evaluarObra } from "@reagenda/engine/evaluar-obra";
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
  const snapshot = await getCurrentWorksite(workId);
  if (!snapshot) notFound();
  const evaluations = evaluarObra({ obra: snapshot, entregasPorRequerimiento: {} });

  return (
    <>
      <SessionHeader personName={account.personaName} roleLabel={account.roleLabel} workName={work.workName} actions={<SignOutButton />} />
      <main className="mx-auto w-full max-w-5xl px-6 py-8">
        <h1 className="font-display text-2xl font-bold">{work.workName}</h1>
        <p className="mt-2 text-sm text-texto/75">Revisión {snapshot.revision} · carga CSV sintética provisional para P-CER, P-PIN y P-MOL</p>
        <section aria-labelledby="readiness-title" className="mt-8">
          <h2 id="readiness-title" className="font-display text-xl font-bold">Estado de partidas</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {evaluations.map((item) => (
              <article key={item.workItemId} className="rounded-2xl border border-texto/10 bg-superficie p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-bold">{item.workItemId}</h3>
                    <p className="mt-1 text-sm text-texto/75">{snapshot.workItems.find((partida) => partida.workItemId === item.workItemId)?.name}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${
                    item.readiness === "verde" ? "bg-lw-green/15 text-lw-green" :
                    item.readiness === "amarillo" ? "bg-lw-amber/15 text-lw-amber" :
                    item.readiness === "por_verificar" ? "bg-lw-slate/15 text-texto/75" : "bg-lw-red/15 text-lw-red"
                  }`}>
                    {item.readiness === "verde" ? "Cubierta" : item.readiness === "amarillo" ? "En riesgo" : item.readiness === "por_verificar" ? "Por verificar" : "Con faltante"}
                  </span>
                </div>
                <p className="mt-4 text-sm">{item.progress === null ? "Avance: dato pendiente" : `Avance: ${item.progress}%`}</p>
                <p className="mt-1 text-sm">Faltante calculado: {item.totalShortageQuantity} {snapshot.requirements.find((req) => req.workItemId === item.workItemId)?.unit ?? "unidades"}</p>
                <ul className="mt-3 space-y-2 text-sm text-texto/75">
                  {item.restrictions.map((restriction) => <li key={restriction.restrictionId}>{restriction.reason}</li>)}
                  {item.shortages.filter((shortage) => shortage.shortageQuantity > 0).map((shortage) => <li key={shortage.assignmentId}>
                    {shortage.aliasId ?? shortage.assignmentId}: faltan {shortage.shortageQuantity} {shortage.unit} el {shortage.date} a las {shortage.startTime}
                  </li>)}
                  {item.concurrentDemands?.map((demand) => <li key={`${demand.requirementId}-${demand.date}-${demand.startTime}`}>
                    Demanda simultánea: {demand.requiredQuantity} {demand.unit}, disponibles {demand.availableQuantity}; faltan {demand.shortageQuantity}. Reparto pendiente de terreno.
                  </li>)}
                </ul>
              </article>
            ))}
          </div>
        </section>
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
