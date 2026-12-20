"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { SessionHeader } from "@/components/access/SessionHeader";
import { SignOutButton } from "@/components/access/SignOutButton";
import { Notice } from "@/components/status/Notice";
import { Button } from "@/components/ui/button";
import { useRequestReview } from "@/hooks/use-chat-mutations";
import { API_MOCKS_ENABLED } from "@/lib/api/http";
import { canReviewWorksite } from "@/lib/auth/can-review-worksite";
import { useSessionViewer } from "@/lib/auth/session-context";

export const WorksiteHeader = ({ workName, paused }: { workName: string; paused: boolean }) => {
  const viewer = useSessionViewer();
  const router = useRouter();
  const review = useRequestReview();
  const reviewInProgress = useRef(false);
  const canReview = canReviewWorksite(viewer.role);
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

  const reviewButton = canReview && (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full sm:w-auto"
      disabled={paused || review.isPending}
      onClick={startReview}
    >
      <RefreshCw aria-hidden className={review.isPending ? "animate-spin" : undefined} />
      Revisar Partidas
    </Button>
  );

  return (
    <>
      <SessionHeader
        personName={viewer.personaName}
        roleLabel={viewer.roleLabel}
        workName={workName}
        primaryAction={reviewButton}
        actions={<SignOutButton />}
      />
      {canReview && (API_MOCKS_ENABLED || paused || !review.isIdle) && (
        <div className="space-y-2 px-4 pb-3 sm:px-12">
          {API_MOCKS_ENABLED && <Notice tone="info">Revisión en modo de prueba.</Notice>}
          {paused && <Notice tone="info">El agente está en pausa.</Notice>}
          {review.isPending && <Notice tone="info">Revisando partidas…</Notice>}
          {review.isSuccess && <Notice tone="success">Revisión completada.</Notice>}
          {review.isError && <Notice tone="error">{review.error.message}</Notice>}
        </div>
      )}
    </>
  );
};
