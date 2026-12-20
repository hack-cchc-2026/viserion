"use client";

import { useQuery } from "@tanstack/react-query";
import { getAuditLog } from "@/lib/api/admin";
import { queryKeys } from "@/lib/api/query-keys";
import { useSessionViewer } from "@/lib/auth/session-context";

export function useAuditLog() {
  const { actorId } = useSessionViewer();
  return useQuery({
    queryKey: queryKeys.auditLog(actorId),
    queryFn: getAuditLog,
  });
}
