import { ArrowLeft, Building2, ClipboardList, MessageSquare, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { AccessDenied } from "@/components/access/AccessDenied";
import { SessionHeader } from "@/components/access/SessionHeader";
import { SignOutButton } from "@/components/access/SignOutButton";
import { Button } from "@/components/ui/button";
import type { CanonicalRole } from "@reagenda/db/contracts";
import { requireSession } from "@/lib/auth/guards";
import { ADMIN_PATH, CHAT_PATH, WORKSITES_PATH } from "@/lib/auth/paths";
import { SessionProvider } from "@/lib/auth/session-context";
import { listAuthorizedWorksites } from "@/lib/auth/worksites";
import { loadWorkItemCards } from "@/lib/worksite/work-item-cards";
import { Suspense } from "react";
import { WorkItemsBoard } from "./_components/WorkItemsBoard";
import { WorksiteActions } from "./_components/WorksiteActions";
import { WorksiteViews } from "./_components/WorksiteViews";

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

  // Revisión de Oscar para Mike (present-site-manager-briefing 4.1): la evaluación de partidas pasó sin
  // cambios a lib/worksite/work-item-cards.ts, para que GET /api/briefing cuente las mismas partidas.
  const cards = await loadWorkItemCards(snapshot);
  const roleViews = ROLE_VIEWS[account.role] ?? [];
  const viewer = { actorId: account.actorId, role: account.role, workId, personaName: account.personaName, roleLabel: account.roleLabel };
  const synthetic = /\(sint[eé]tico\)/i.test(work.workName);
  const displayName = work.workName.replace(/\s*\(sint[eé]tico\)\s*/i, "").trim();
  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-fondo text-texto">
      <SessionHeader personName={account.personaName} roleLabel={account.roleLabel} workName={work.workName} actions={<SignOutButton />} />
      <main className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-6 py-8">
          {/* Revisión de Oscar para Mike (present-site-manager-briefing 4.1): encabezado compacto en celular
              (accesos como íconos con nombre accesible) para que la vista Leadway quepa en la pantalla. */}
          <div className="flex items-start justify-between gap-3 border-b border-texto/10 pb-4 sm:pb-6">
            <div className="flex min-w-0 items-start gap-4">
              <Building2 className="mt-1 hidden size-8 shrink-0 text-texto/75 sm:block" aria-hidden />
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
              <WorksiteActions>
                {roleViews.map(({ label, href, icon: Icon }, index) => (
                  <Button
                    key={href}
                    asChild
                    variant={index === 0 ? "default" : "outline"}
                    className="size-11 p-0 sm:h-12 sm:w-auto sm:px-4"
                  >
                    <Link href={href} aria-label={label} title={label}>
                      <Icon aria-hidden />
                      <span className="hidden sm:inline">{label}</span>
                    </Link>
                  </Button>
                ))}
              </WorksiteActions>
            )}
          </div>
          {/* Revisión de Oscar para Mike (present-site-manager-briefing 4.1): el tablero pasa al apartado
              Partidas y la vista Leadway (informe del agente) ocupa la pantalla al entrar. */}
          <SessionProvider viewer={viewer}>
            <WorksiteViews partidas={<WorkItemsBoard items={cards} />} />
          </SessionProvider>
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
