"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { requestReview, sendMessage } from "@/lib/api/conversation";
import { decideProposal } from "@/lib/api/proposals";
import { queryKeys } from "@/lib/api/query-keys";
import type { ProposalDecisionRequest } from "@/lib/contracts/proposal-decision.schemas";
import { useSessionViewer } from "@/lib/auth/session-context";

export function useRefreshChat() {
  const queryClient = useQueryClient();
  const { actorId } = useSessionViewer();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.conversation(actorId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.inbox(actorId) }),
    ]);
}

export function useSendMessage() {
  const refresh = useRefreshChat();
  return useMutation({
    mutationFn: (text: string) => sendMessage({ text }),
    onSettled: refresh,
  });
}

export function useRequestReview() {
  const refresh = useRefreshChat();
  return useMutation({
    mutationFn: requestReview,
    onSettled: refresh,
  });
}

export function useProposalDecision() {
  const refresh = useRefreshChat();
  return useMutation({
    mutationFn: ({ proposalId, decision }: { proposalId: string; decision: ProposalDecisionRequest }) =>
      decideProposal(proposalId, decision),
    onSettled: refresh,
  });
}
