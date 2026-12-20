"use client";

import { useQuery } from "@tanstack/react-query";
import { getConversation } from "@/lib/api/conversation";
import { queryKeys } from "@/lib/api/query-keys";
import type { Conversation } from "@/lib/contracts/conversation.schemas";
import { useSessionViewer } from "@/lib/auth/session-context";

const AWAITING_POLL_MS = 3000;

function isAwaitingConformity(conversation: Conversation | undefined) {
  return conversation?.entries.some(
    (entry) => entry.kind === "proposal" && entry.proposal.status === "espera_conformidad",
  );
}

export function useConversation() {
  const { actorId } = useSessionViewer();
  return useQuery({
    queryKey: queryKeys.conversation(actorId),
    queryFn: getConversation,
    refetchInterval: (query) => (isAwaitingConformity(query.state.data) ? AWAITING_POLL_MS : false),
  });
}
