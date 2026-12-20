import { request } from "./http";
import { API_ROUTES } from "./routes";
import {
  proposalDecisionRequestSchema,
  proposalDecisionResponseSchema,
  type ProposalDecisionRequest,
} from "@/lib/contracts/proposal-decision.schemas";

export function decideProposal(proposalId: string, input: ProposalDecisionRequest) {
  return request(API_ROUTES.proposalDecision(proposalId), proposalDecisionResponseSchema, {
    method: "POST",
    body: proposalDecisionRequestSchema.parse(input),
  });
}
