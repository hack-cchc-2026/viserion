"use client";

import { useQuery } from "@tanstack/react-query";
import { CONVERSATION_POLL_MS, shouldPollConversation } from "./conversation-polling";
import { getConversation } from "@/lib/api/conversation";
import { queryKeys } from "@/lib/api/query-keys";
import { useSessionViewer } from "@/lib/auth/session-context";

export function useConversation() {
  const { actorId } = useSessionViewer();
  return useQuery({
    queryKey: queryKeys.conversation(actorId),
    queryFn: getConversation,
    refetchInterval: (query) => (shouldPollConversation(query.state.data) ? CONVERSATION_POLL_MS : false),
  });
}
