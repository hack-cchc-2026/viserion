import { z } from "zod";
import { alternativeProposalSchema, decisionRecordSchema } from "./v1.1.schemas";

const reasonSchema = z.string().trim().min(1).max(500);

export const proposalDecisionRequestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("aprobar"), reason: reasonSchema }),
  z.object({ action: z.literal("corregir"), frontId: z.string().min(1), reason: reasonSchema }),
  z.object({ action: z.literal("rechazar"), reason: reasonSchema }),
  // add-live-multiuser-chat 3.1: conformidad del subcontratista; el motivo es opcional solo al confirmar.
  z.object({ action: z.literal("confirmar_cuadrilla"), reason: reasonSchema.optional() }),
  z.object({ action: z.literal("declinar_cuadrilla"), reason: reasonSchema }),
]);

export const proposalDecisionResponseSchema = z.object({
  proposal: alternativeProposalSchema,
  replacement: alternativeProposalSchema.nullable(),
  decision: decisionRecordSchema,
});

export type ProposalDecisionRequest = z.infer<typeof proposalDecisionRequestSchema>;
export type ProposalDecisionResponse = z.infer<typeof proposalDecisionResponseSchema>;
