"use client";

import { useQuery } from "@tanstack/react-query";
import { getConversation } from "@/lib/api/conversation";
import { queryKeys } from "@/lib/api/query-keys";
import type { Conversation } from "@/lib/contracts/conversation.schemas";

const AWAITING_POLL_MS = 3000;

function isAwaitingConformity(conversation: Conversation | undefined) {
  return conversation?.entries.some(
    (entry) => entry.kind === "proposal" && entry.proposal.status === "espera_conformidad",
  );
}

export function useConversation() {
  return useQuery({
    queryKey: queryKeys.conversation,
    queryFn: getConversation,
    refetchInterval: (query) => (isAwaitingConformity(query.state.data) ? AWAITING_POLL_MS : false),
  });
}
