import { request } from "./http";
import { API_ROUTES } from "./routes";
import {
  agentControlRequestSchema,
  agentControlResponseSchema,
  auditLogViewSchema,
  resetWorksiteRequestBodySchema,
  resetWorksiteResponseSchema,
  type AgentControlRequest,
  type ResetWorksiteRequestBody,
} from "@/lib/contracts/admin.schemas";

export function getAuditLog() {
  return request(API_ROUTES.auditLog, auditLogViewSchema);
}

export function controlAgent(input: AgentControlRequest) {
  return request(API_ROUTES.agentControl, agentControlResponseSchema, {
    method: "POST",
    body: agentControlRequestSchema.parse(input),
  });
}

export function resetWorksite(input: ResetWorksiteRequestBody) {
  return request(API_ROUTES.worksiteReset, resetWorksiteResponseSchema, {
    method: "POST",
    body: resetWorksiteRequestBodySchema.parse(input),
  });
}
