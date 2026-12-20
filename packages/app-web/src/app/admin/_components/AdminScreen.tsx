"use client";

import type { ReactNode } from "react";
import { AdminBar } from "./AdminBar";
import { AdminFeedback } from "./AdminFeedback";
import { DailyAnalysisCard } from "./DailyAnalysisCard";
import { ResetWorksiteCard } from "./ResetWorksiteCard";
import { lastPauseChange, toHistoryEntries } from "./audit-view";
import { AgentStatus } from "@/components/admin/AgentStatus";
import { HistoryTimeline } from "@/components/admin/HistoryTimeline";
import { MessageSquare } from "lucide-react";
import { HeaderLink } from "@/components/access/HeaderLink";
import { SessionHeader } from "@/components/access/SessionHeader";
import { SignOutButton } from "@/components/access/SignOutButton";
import { Notice } from "@/components/status/Notice";
import { Button } from "@/components/ui/button";
import { useAdminReview, useAgentControl, useWorksiteReset } from "@/hooks/use-admin-mutations";
import { useAuditLog } from "@/hooks/use-audit-log";
import { API_MOCKS_ENABLED } from "@/lib/api/http";
import { CHAT_PATH } from "@/lib/auth/paths";
import { useSessionViewer } from "@/lib/auth/session-context";
import type { AuditLogView } from "@/lib/contracts/admin.schemas";

export function AdminScreen({ canRunGlobalAnalysis }: { canRunGlobalAnalysis: boolean }) {
  const auditLog = useAuditLog();

  if (auditLog.isPending) {
    return (
      <ScreenFrame>
        <p role="status" className="m-auto text-sm text-muted-foreground">
          Cargando el registro…
        </p>
      </ScreenFrame>
    );
  }

  if (auditLog.isError) {
    return (
      <ScreenFrame>
        <div className="m-auto flex w-full max-w-md flex-col gap-3 px-4">
          <Notice tone="error">{auditLog.error.message}</Notice>
          <Button variant="outline" className="h-11" onClick={() => auditLog.refetch()}>
            Reintentar
          </Button>
        </div>
      </ScreenFrame>
    );
  }

  return <AdminLayout log={auditLog.data} canRunGlobalAnalysis={canRunGlobalAnalysis} />;
}

function ScreenFrame({ children }: { children: ReactNode }) {
  const viewer = useSessionViewer();

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-fondo text-texto">
      {API_MOCKS_ENABLED && (
        <p className="bg-muted px-4 py-1 text-center text-xs text-muted-foreground">
          Datos de prueba: esta pantalla no está conectada al servidor.
        </p>
      )}
      <div className="border-b border-border">
        <SessionHeader
          personName={viewer.personaName}
          roleLabel={viewer.roleLabel}
          actions={
            <>
              <HeaderLink href={CHAT_PATH} label="Abrir chat" icon={MessageSquare} />
              <SignOutButton />
            </>
          }
        />
      </div>
      {children}
    </div>
  );
}

function AdminLayout({ log, canRunGlobalAnalysis }: { log: AuditLogView; canRunGlobalAnalysis: boolean }) {
  const control = useAgentControl();
  const review = useAdminReview();
  const reset = useWorksiteReset();
  const busy = control.isPending || review.isPending || reset.isPending;
  const clearFeedback = () => {
    control.reset();
    review.reset();
    reset.reset();
  };
  const pauseChange = lastPauseChange(log);

  return (
    <ScreenFrame>
      <AdminBar log={log} control={control} review={review} busy={busy} onAction={clearFeedback} />
      <AdminFeedback log={log} control={control} review={review} reset={reset} />
      <main className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-6 sm:px-12 lg:grid-cols-3">
          <section aria-labelledby="audit-title" className="flex min-w-0 flex-col gap-3 lg:col-span-2">
            <div>
              <h1 id="audit-title" className="font-display text-xl font-bold">
                Registro de {log.workItemId}
              </h1>
              <p className="text-sm text-muted-foreground">Cada hecho en orden, con quién lo hizo y a qué hora.</p>
            </div>
            <div className="rounded-xl border border-border bg-card px-4">
              <HistoryTimeline entries={toHistoryEntries(log)} />
            </div>
          </section>
          <aside aria-label="Estado y acciones del agente" className="flex flex-col gap-4 lg:pt-14">
            <AgentStatus
              paused={log.agentPaused}
              pausedBy={pauseChange?.by}
              pausedAt={pauseChange?.at}
              canControl={false}
            />
            {canRunGlobalAnalysis && <DailyAnalysisCard />}
            <ResetWorksiteCard reset={reset} disabled={busy} onAction={clearFeedback} />
          </aside>
        </div>
      </main>
    </ScreenFrame>
  );
}
