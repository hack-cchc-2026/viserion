"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { getBriefing, reviewWithSteps } from "@/lib/api/briefing";
import { ApiError } from "@/lib/api/http";
import { queryKeys } from "@/lib/api/query-keys";
import { useSessionViewer } from "@/lib/auth/session-context";
import type { ReviewStep, ToolGroup } from "@/lib/contracts/briefing.schemas";
import { pollIntervalOf } from "@/app/obras/[workId]/_components/briefing-view";

// present-site-manager-briefing 3.2 y 4.1 (design.md, decisiones 4 y 5).

/** Informe de la obra. Se actualiza solo, sin recargar (intervalo en `pollIntervalOf`). */
export function useBriefing() {
  const { actorId } = useSessionViewer();
  return useQuery({
    queryKey: queryKeys.briefing(actorId),
    queryFn: getBriefing,
    refetchInterval: (query) => pollIntervalOf(query.state.data),
  });
}

export type LiveReview = {
  running: boolean;
  current: ReviewStep | null;
  activeGroup: ToolGroup | null;
  usedGroups: ToolGroup[];
  error: string | null;
};

const IDLE: LiveReview = { running: false, current: null, activeGroup: null, usedGroups: [], error: null };

/** Revisión con pasos en vivo. Al cerrar, vuelve a leer informe, conversación, bandeja y tablero del servidor. */
export function useLiveReview() {
  const { actorId } = useSessionViewer();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [review, setReview] = useState<LiveReview>(IDLE);
  const runningRef = useRef(false);

  const start = useCallback(
    async (origin: "entry" | "manual") => {
      if (runningRef.current) return;
      runningRef.current = true;
      setReview({ ...IDLE, running: true });
      try {
        for await (const event of reviewWithSteps(origin)) {
          if ("step" in event) {
            const { group } = event.step;
            setReview((prev) => ({
              ...prev,
              current: event.step,
              activeGroup: group,
              usedGroups: group && !prev.usedGroups.includes(group) ? [...prev.usedGroups, group] : prev.usedGroups,
            }));
          } else if (!event.end.ok) {
            setReview((prev) => ({ ...prev, error: event.end.error ?? "No pude terminar la revisión." }));
          }
        }
      } catch (error) {
        setReview((prev) => ({ ...prev, error: error instanceof ApiError ? error.message : "No pude terminar la revisión." }));
      } finally {
        runningRef.current = false;
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.briefing(actorId) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.conversation(actorId) }),
          queryClient.invalidateQueries({ queryKey: queryKeys.inbox(actorId) }),
        ]);
        // El tablero de Partidas se arma en el servidor: se vuelve a pedir con los datos nuevos.
        router.refresh();
        setReview((prev) => ({ ...prev, running: false, current: null, activeGroup: null }));
      }
    },
    [actorId, queryClient, router],
  );

  return { review, start };
}
