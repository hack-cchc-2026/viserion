"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { controlAgent, resetWorksite, runDailyAnalysis } from "@/lib/api/admin";
import { requestReview } from "@/lib/api/conversation";
import { queryKeys } from "@/lib/api/query-keys";
import type { AgentControlAction } from "@/lib/contracts/admin.schemas";
import { useSessionViewer } from "@/lib/auth/session-context";

function useRefreshAuditLog() {
  const queryClient = useQueryClient();
  const { actorId } = useSessionViewer();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.auditLog(actorId) });
}

export function useAgentControl() {
  const refresh = useRefreshAuditLog();
  return useMutation({
    mutationFn: (action: AgentControlAction) => controlAgent({ action, reason: null }),
    onSettled: refresh,
  });
}

export function useAdminReview() {
  const refresh = useRefreshAuditLog();
  return useMutation({
    mutationFn: requestReview,
    onSettled: refresh,
  });
}

export const useDailyAnalysis = () => {
  const refresh = useRefreshAuditLog();
  return useMutation({
    mutationFn: runDailyAnalysis,
    retry: false,
    onSettled: () => { void refresh(); },
  });
};

const RESET_REASON = "Reinicio de la obra sintética desde administración para ensayar la demo.";

export function useWorksiteReset() {
  const refresh = useRefreshAuditLog();
  return useMutation({
    mutationFn: () => resetWorksite({ reason: RESET_REASON }),
    onSettled: refresh,
  });
}
