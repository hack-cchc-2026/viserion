import { ArrowLeft, ClipboardList, MessageSquare, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { evaluateWorksite, plural } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { getDailyProgressSummaries } from "@reagenda/db/s7";
import { AccessDenied } from "@/components/access/AccessDenied";
import { SessionHeader } from "@/components/access/SessionHeader";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/access/SignOutButton";
import type { CanonicalRole } from "@reagenda/db/contracts";
import { requireSession } from "@/lib/auth/guards";
import { ADMIN_PATH, CHAT_PATH, WORKSITES_PATH } from "@/lib/auth/paths";
import { listAuthorizedWorksites } from "@/lib/auth/worksites";
import { Suspense } from "react";

type RoleView = { label: string; href: string; icon: LucideIcon };

const CHAT_VIEW: RoleView = { label: "Abrir chat", href: CHAT_PATH, icon: MessageSquare };

const ROLE_VIEWS: Partial<Record<CanonicalRole, RoleView[]>> = {
  site_manager: [{ ...CHAT_VIEW, label: "Abrir bandeja y chat" }],
  admin: [{ label: "Abrir historial y controles", href: ADMIN_PATH, icon: ClipboardList }, CHAT_VIEW],
  procurement: [CHAT_VIEW],
  warehouse: [CHAT_VIEW],
  subcontractor: [CHAT_VIEW],
};

async function WorksitePageContent({ params }: { params: Promise<{ workId: string }> }) {
  const [account, { workId }] = await Promise.all([requireSession(), params]);
  if (account.workId !== workId) {
    return (
      <main className="flex min-h-dvh flex-1 items-center justify-center bg-fondo text-texto">
        <AccessDenied homeHref={WORKSITES_PATH} homeLabel="Volver a obras" />
      </main>
    );
  }

  const work = await prisma.work.findUnique({
    where: { workId },
    select: { workName: true },
  });
  const snapshot = work ? await getCurrentWorksite(workId) : null;
  if (!work || !snapshot) redirect(WORKSITES_PATH);
  const hasOtherWorksites = (await listAuthorizedWorksites(account)).length > 1;

  const [avisosRecepcionConfirmados, progressSummaries] = await Promise.all([
    prisma.internalNotice.findMany({
      where: {
        workId,
        revision: snapshot.revision,
        kind: "aviso_recepcion_confirmado",
      },
      select: { workItemId: true, materialId: true, revision: true },
    }),
    getDailyProgressSummaries(workId, snapshot.simulatedNow.slice(0, 10)),
  ]);
  const progresoPorPartida = Object.fromEntries(progressSummaries.map((item) => [item.workItemId, {
    progress: item.progress,
    deviation: item.deviation,
  }]));
  const evaluations = await evaluateWorksite({
    db: prisma,
    snapshot,
    avisosRecepcionConfirmados,
    progresoPorPartida,
  });
  const roleViews = ROLE_VIEWS[account.role] ?? [];

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-fondo text-texto">
      <SessionHeader personName={account.personaName} roleLabel={account.roleLabel} workName={work.workName} actions={<SignOutButton />} />
      <main className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl px-6 py-8">
          <h1 className="font-display text-2xl font-bold">{work.workName}</h1>
          <p className="mt-2 text-sm text-texto/75">Revisión {snapshot.revision} · carga CSV sintética provisional para P-CER, P-PIN y P-MOL</p>
          {roleViews.length > 0 && (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {roleViews.map(({ label, href, icon: Icon }, index) => (
                <Button key={href} asChild variant={index === 0 ? "default" : "outline"} className="h-12 w-full sm:w-auto">
                  <Link href={href}>
                    <Icon aria-hidden />
                    {label}
                  </Link>
                </Button>
              ))}
            </div>
          )}
          <section aria-labelledby="readiness-title" className="mt-8">
            <h2 id="readiness-title" className="font-display text-xl font-bold">Estado de partidas</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {evaluations.map((item) => {
                const progress = progressSummaries.find((summary) => summary.workItemId === item.workItemId);
                const itemName = snapshot.workItems.find((partida) => partida.workItemId === item.workItemId)?.name;
                const unit = snapshot.workItems.find((workItem) => workItem.workItemId === item.workItemId)?.unit ?? "unidades";
                return (
                  <article key={item.workItemId} className="rounded-2xl border border-texto/10 bg-superficie p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-display text-lg font-bold">{item.workItemId}</h3>
                        <p className="mt-1 text-sm text-texto/75">{itemName}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${
                        item.readiness === "verde" ? "bg-lw-green/15 text-lw-green" :
                        item.readiness === "amarillo" ? "bg-lw-amber/15 text-lw-amber" :
                        item.readiness === "por_verificar" ? "bg-lw-slate/15 text-texto/75" : "bg-lw-red/15 text-lw-red"
                      }`}>
                        {item.readiness === "verde" ? "Cubierta" : item.readiness === "amarillo" ? "En riesgo" : item.readiness === "por_verificar" ? "Por verificar" : "Con faltante"}
                      </span>
                    </div>
                    <p className="mt-4 text-sm">
                      {item.progress === null
                        ? "Avance: dato pendiente"
                        : `Avance: ${item.progress}% real${progress?.plannedProgress !== null && progress?.plannedProgress !== undefined ? ` frente a ${progress.plannedProgress}% previsto` : ""}${progress?.executedQuantity !== null && progress?.executedQuantity !== undefined ? ` (${progress.executedQuantity} ${unit} ejecutados)` : ""}`}
                    </p>
                    {progress?.dailyPlannedQuantity ? (
                      <div className="mt-1 space-y-1 text-sm text-texto/75">
                        <p>Plan del día: {progress.dailyPlannedQuantity} {unit}; ejecutado: {progress.dailyExecutedQuantity === null ? "dato pendiente" : `${progress.dailyExecutedQuantity} ${unit}`}</p>
                        <p>Saldo del día: {progress.dailyRemainingQuantity === null ? "dato pendiente" : `${progress.dailyRemainingQuantity} ${unit}`}; saldo total: {progress.remainingTotalQuantity === null ? "dato pendiente" : `${progress.remainingTotalQuantity} ${unit}`}</p>
                        {progress.expectedConsumptionRemaining !== null && <p>Consumo previsto restante: {progress.expectedConsumptionRemaining} {unit}</p>}
                        {item.deviation !== null && <p>Desviación acumulada: {item.deviation} {unit}</p>}
                      </div>
                    ) : null}
                    <p className="mt-1 text-sm">Faltante calculado: {plural(item.totalShortageQuantity, item.shortages[0]?.unit ?? "unidad")}</p>
                    <ul className="mt-3 space-y-2 text-sm text-texto/75">
                      {item.restrictions.map((restriction) => <li key={restriction.restrictionId}>{restriction.reason}</li>)}
                      {item.shortages.filter((shortage) => shortage.shortageQuantity > 0).map((shortage) => <li key={shortage.assignmentId}>
                        {shortage.aliasId ?? shortage.assignmentId}: faltan {plural(shortage.shortageQuantity, shortage.unit)} el {shortage.date} a las {shortage.startTime}
                      </li>)}
                      {item.concurrentDemands?.map((demand) => <li key={`${demand.requirementId}-${demand.date}-${demand.startTime}`}>
                        Demanda simultánea: {plural(demand.requiredQuantity, demand.unit)}, disponibles {demand.availableQuantity}; faltan {demand.shortageQuantity}. Reparto pendiente de terreno.
                      </li>)}
                    </ul>
                  </article>
                );
              })}
            </div>
          </section>
          {hasOtherWorksites && (
            <Button asChild variant="outline" className="mt-6 h-12">
              <Link href={WORKSITES_PATH}>
                <ArrowLeft aria-hidden />
                Volver a obras
              </Link>
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}

export default function WorksitePage({ params }: { params: Promise<{ workId: string }> }) {
  return (
    <Suspense>
      <WorksitePageContent params={params} />
    </Suspense>
  );
}
