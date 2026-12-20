"use client";

import { useEffect } from "react";
import { actorName, agentStateLabel } from "./audit-view";
import { Notice } from "@/components/status/Notice";
import type { useAdminReview, useAgentControl, useWorksiteReset } from "@/hooks/use-admin-mutations";
import type { AuditLogView } from "@/lib/contracts/admin.schemas";
import { timeOf } from "@/lib/format/dates";

const SUCCESS_FEEDBACK_MS = 5000;

type AdminFeedbackProps = {
  log: AuditLogView;
  control: ReturnType<typeof useAgentControl>;
  review: ReturnType<typeof useAdminReview>;
  reset: ReturnType<typeof useWorksiteReset>;
};

function useDismissOnSuccess(status: string, reset: () => void) {
  useEffect(() => {
    if (status !== "success") return;
    const timer = setTimeout(reset, SUCCESS_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [status, reset]);
}

function reviewMessage(newEntries: number) {
  if (newEntries === 0) return "Revisé las partidas: no hay novedades.";
  return `Revisé las partidas: ${newEntries === 1 ? "hay 1 novedad" : `hay ${newEntries} novedades`}.`;
}

export function AdminFeedback({ log, control, review, reset }: AdminFeedbackProps) {
  useDismissOnSuccess(control.status, control.reset);
  useDismissOnSuccess(review.status, review.reset);
  useDismissOnSuccess(reset.status, reset.reset);

  const notices = [];

  if (control.error) {
    notices.push(
      <Notice key="control" tone="error">
        {control.error.message} Se mantiene el último estado confirmado: {agentStateLabel(log.agentPaused)}.
      </Notice>,
    );
  } else if (control.data) {
    const { event, agentPaused } = control.data;
    notices.push(
      <Notice key="control" tone="success">
        {agentPaused ? "Agente en pausa." : "Agente reanudado."} Quedó registrado a nombre de {actorName(log, event)} a
        las {timeOf(event.occurredAt)}.
      </Notice>,
    );
  }

  if (review.error) {
    notices.push(
      <Notice key="review" tone="error">
        {review.error.message}
      </Notice>,
    );
  } else if (review.data) {
    notices.push(
      <Notice key="review" tone="info">
        {reviewMessage(review.data.newEntries)}
      </Notice>,
    );
  }

  if (reset.error) {
    notices.push(
      <Notice key="reset" tone="error">
        {reset.error.message} La obra sigue en el plan versión {log.currentPlanVersion}.
      </Notice>,
    );
  } else if (reset.data) {
    notices.push(
      <Notice key="reset" tone="success">
        Obra reiniciada: plan versión {reset.data.planVersion} y agente activo. Quedó registrado a las{" "}
        {timeOf(reset.data.restoredAt)}.
      </Notice>,
    );
  }

  if (notices.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 px-4 pt-3 sm:px-12">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2">{notices}</div>
    </div>
  );
}
