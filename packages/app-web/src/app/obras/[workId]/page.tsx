import { ArrowLeft, Building2, ClipboardList, MessageSquare, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { evaluateWorksite } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { getDailyProgressSummaries } from "@reagenda/db/s7";
import { AccessDenied } from "@/components/access/AccessDenied";
import { SessionHeader } from "@/components/access/SessionHeader";
import { SignOutButton } from "@/components/access/SignOutButton";
import { Button } from "@/components/ui/button";
import type { CanonicalRole } from "@reagenda/db/contracts";
import { requireSession } from "@/lib/auth/guards";
import { ADMIN_PATH, CHAT_PATH, WORKSITES_PATH } from "@/lib/auth/paths";
import { SessionProvider } from "@/lib/auth/session-context";
import { listAuthorizedWorksites } from "@/lib/auth/worksites";
import { Suspense } from "react";
import { toWorkItemCard } from "./_components/work-item-view";
import { WorkItemsBoard } from "./_components/WorkItemsBoard";
import { WorksiteActions } from "./_components/WorksiteActions";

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
  const supplierNames = new Map(snapshot.purchaseOrderLines
    .filter((line): line is typeof line & { supplierId: string; supplierName: string } =>
      line.supplierId !== null && Boolean(line.supplierName))
    .map((line) => [line.supplierId, line.supplierName]));
  const actorNames = new Map(snapshot.actors.map((actor) => [actor.actorId, actor.personaName]));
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
  const synthetic = /\(sint[eé]tico\)/i.test(work.workName);
  const displayName = work.workName.replace(/\s*\(sint[eé]tico\)\s*/i, "").trim();
  const cards = evaluations.map((evaluation) => {
    const progress = progressSummaries.find((summary) => summary.workItemId === evaluation.workItemId);
    return toWorkItemCard(
      evaluation,
      snapshot.workItems.find((workItem) => workItem.workItemId === evaluation.workItemId),
      progress && {
        dailyPlannedQuantity: progress.dailyPlannedQuantity ?? null,
        plannedProgress: progress.plannedProgress ?? null,
        executedQuantity: progress.executedQuantity ?? null,
      },
      {
        purchaseOrderLines: snapshot.purchaseOrderLines,
        supplierNames,
        assignments: snapshot.plan.filter((assignment) => assignment.workItemId === evaluation.workItemId),
        requirements: snapshot.requirements,
        crews: snapshot.crews,
        actorNames,
        receiptNotices: avisosRecepcionConfirmados,
      },
    );
  });

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-fondo text-texto">
      <SessionHeader personName={account.personaName} roleLabel={account.roleLabel} workName={work.workName} actions={<SignOutButton />} />
      <main className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl px-6 py-8">
          <div className="flex flex-col gap-5 border-b border-texto/10 pb-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <Building2 className="mt-1 size-8 shrink-0 text-texto/75" aria-hidden />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold sm:text-3xl">{displayName}</h1>
                  {synthetic && (
                    <span className="rounded-full bg-superficie px-2.5 py-0.5 text-xs font-medium text-texto/75">Sintético</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-texto/75">Revisión {snapshot.revision} · Carga CSV provisional</p>
              </div>
            </div>
            {roleViews.length > 0 && (
              <SessionProvider viewer={{ actorId: account.actorId, role: account.role, workId, personaName: account.personaName, roleLabel: account.roleLabel }}>
                <WorksiteActions paused={snapshot.control.agentPaused}>
                  {roleViews.map(({ label, href, icon: Icon }, index) => (
                    <Button key={href} asChild variant={index === 0 ? "default" : "outline"} className="h-12 w-full sm:w-auto">
                      <Link href={href}>
                        <Icon aria-hidden />
                        {label}
                      </Link>
                    </Button>
                  ))}
                </WorksiteActions>
              </SessionProvider>
            )}
          </div>
          <WorkItemsBoard items={cards} />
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
