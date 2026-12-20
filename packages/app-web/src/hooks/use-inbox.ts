"use client";

import { useQuery } from "@tanstack/react-query";
import { getInbox } from "@/lib/api/inbox";
import { queryKeys } from "@/lib/api/query-keys";
import type { Inbox } from "@/lib/contracts/inbox.schemas";
import { useSessionViewer } from "@/lib/auth/session-context";

const AWAITING_POLL_MS = 3000;

function isAwaiting(inbox: Inbox | undefined) {
  return inbox?.notifications.some((notification) => notification.status === "awaiting");
}

export function useInbox() {
  const { actorId } = useSessionViewer();
  return useQuery({
    queryKey: queryKeys.inbox(actorId),
    queryFn: getInbox,
    refetchInterval: (query) => (isAwaiting(query.state.data) ? AWAITING_POLL_MS : false),
  });
}
