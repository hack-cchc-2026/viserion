import { z } from "zod";
import { actorDirectoryEntrySchema, auditLogResponseSchema, isoDateTimeSchema } from "./v1.1.schemas";

export const auditEventSchema = auditLogResponseSchema.shape.events.element;

export const auditLogViewSchema = auditLogResponseSchema.extend({
  workName: z.string().min(1),
  actors: z.array(actorDirectoryEntrySchema),
});

export const agentControlActionSchema = z.enum(["pausar_agente", "reanudar_agente"]);

export const agentControlRequestSchema = z.object({
  action: agentControlActionSchema,
  reason: z.string().trim().min(1).max(500).nullable(),
});

export const agentControlResponseSchema = z.object({
  agentPaused: z.boolean(),
  event: auditEventSchema,
});

export const resetWorksiteRequestBodySchema = z.object({
  reason: z.string().trim().min(1).max(500),
});

export const resetWorksiteResponseSchema = z.object({
  ok: z.literal(true),
  workId: z.string().min(1),
  planVersion: z.number().int().positive(),
  revision: z.number().int().positive(),
  simulatedNow: isoDateTimeSchema,
  restoredAt: isoDateTimeSchema,
});

export type AuditEvent = z.infer<typeof auditEventSchema>;
export type AuditLogView = z.infer<typeof auditLogViewSchema>;
export type AgentControlAction = z.infer<typeof agentControlActionSchema>;
export type AgentControlRequest = z.infer<typeof agentControlRequestSchema>;
export type AgentControlResponse = z.infer<typeof agentControlResponseSchema>;
export type ResetWorksiteRequestBody = z.infer<typeof resetWorksiteRequestBodySchema>;
export type ResetWorksiteResponse = z.infer<typeof resetWorksiteResponseSchema>;
