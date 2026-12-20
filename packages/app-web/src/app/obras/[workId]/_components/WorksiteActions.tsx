"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Notice } from "@/components/status/Notice";
import { Button } from "@/components/ui/button";
import { useRequestReview } from "@/hooks/use-chat-mutations";
import { API_MOCKS_ENABLED } from "@/lib/api/http";
import { canReviewWorksite } from "@/lib/auth/can-review-worksite";
import { useSessionViewer } from "@/lib/auth/session-context";

const REVIEW_SUCCESS_MS = 5000;

export const WorksiteActions = ({ children, paused }: { children: ReactNode; paused: boolean }) => {
  const viewer = useSessionViewer();
  const router = useRouter();
  const review = useRequestReview();
  const { isSuccess, reset } = review;
  const reviewInProgress = useRef(false);
  const canReview = canReviewWorksite(viewer.role);

  useEffect(() => {
    if (!isSuccess) return;
    const timer = setTimeout(reset, REVIEW_SUCCESS_MS);
    return () => clearTimeout(timer);
  }, [isSuccess, reset, review.data]);

  const startReview = () => {
    if (paused || reviewInProgress.current) return;
    reviewInProgress.current = true;
    review.mutate(undefined, {
      onSettled: () => {
        reviewInProgress.current = false;
        router.refresh();
      },
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div role="group" aria-label="Acciones de la obra" className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:justify-end">
        {children}
        {canReview && (
          <Button
            type="button"
            variant="outline"
            className="h-12 w-full sm:w-auto"
            disabled={paused || review.isPending}
            onClick={startReview}
          >
            <RefreshCw aria-hidden className={review.isPending ? "animate-spin" : undefined} />
            Revisar Partidas
          </Button>
        )}
      </div>
      {canReview && (API_MOCKS_ENABLED || paused || !review.isIdle) && (
        <div className="pointer-events-none fixed inset-x-4 bottom-16 z-50 space-y-2 *:shadow-lg sm:bottom-4 sm:left-auto sm:right-6 sm:w-80">
          {API_MOCKS_ENABLED && <Notice tone="info">Revisión en modo de prueba.</Notice>}
          {paused && <Notice tone="info">El agente está en pausa.</Notice>}
          {review.isPending && <Notice tone="info">Revisando partidas…</Notice>}
          {isSuccess && <Notice tone="success">Revisión completada.</Notice>}
          {review.isError && <Notice tone="error">{review.error.message}</Notice>}
        </div>
      )}
    </div>
  );
};
