"use client";

import { Activity, Pause, Play, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { useAdminReview, useAgentControl } from "@/hooks/use-admin-mutations";
import type { AuditLogView } from "@/lib/contracts/admin.schemas";

type AdminBarProps = {
  log: AuditLogView;
  control: ReturnType<typeof useAgentControl>;
  review: ReturnType<typeof useAdminReview>;
  busy: boolean;
  onAction: () => void;
};

export function AdminBar({ log, control, review, busy, onAction }: AdminBarProps) {
  const run = (action: () => void) => () => {
    onAction();
    action();
  };

  const paused = log.agentPaused;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-12">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <p className="font-display font-semibold">{log.workName}</p>
        <p className="lw-tabular text-muted-foreground">Plan versión {log.currentPlanVersion}</p>
        {paused ? (
          <Badge variant="warning">
            <Pause aria-hidden />
            Agente en pausa
          </Badge>
        ) : (
          <Badge variant="outline">
            <Activity aria-hidden className="text-acento" />
            Agente activo
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          className="h-11 min-w-11 px-3"
          aria-label="Revisar ahora"
          title="Revisar ahora"
          disabled={busy}
          onClick={run(() => review.mutate())}
        >
          <RefreshCw aria-hidden className={review.isPending ? "animate-spin" : undefined} />
          <span className="hidden sm:inline">Revisar ahora</span>
        </Button>
        {paused ? (
          <Button className="h-11 px-3" disabled={busy} onClick={run(() => control.mutate("reanudar_agente"))}>
            <Play aria-hidden />
            Reanudar agente
          </Button>
        ) : (
          <Button variant="outline" className="h-11 px-3" disabled={busy} onClick={run(() => control.mutate("pausar_agente"))}>
            <Pause aria-hidden />
            Pausar agente
          </Button>
        )}
      </div>
    </div>
  );
}
