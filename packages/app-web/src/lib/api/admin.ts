import { request } from "./http";
import { API_ROUTES } from "./routes";
import { adminDailyAnalysisResponseSchema } from "@/lib/contracts/admin-daily-analysis.schemas";
import { dailyPreventiveAnalysisRequestSchema } from "@/lib/contracts/v1.1.schemas";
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

export const runDailyAnalysis = () => request(API_ROUTES.adminDailyAnalysis, adminDailyAnalysisResponseSchema, {
  method: "POST",
  body: dailyPreventiveAnalysisRequestSchema.parse({}),
});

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
