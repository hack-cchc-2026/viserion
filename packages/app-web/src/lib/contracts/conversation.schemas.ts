import { z } from "zod";
import {
  actorDirectoryEntrySchema,
  alternativeProposalSchema,
  crewSchema,
  decisionRecordSchema,
  deliveryCommitmentSchema,
  isoDateTimeSchema,
  readinessEvaluationSchema,
  workFrontSchema,
} from "./v1.1.schemas";

export const AGENT_AUTHOR_ID = "agent";

const entryBase = {
  entryId: z.string().min(1),
  occurredAt: isoDateTimeSchema,
};

export const messageEntrySchema = z.object({
  ...entryBase,
  kind: z.literal("message"),
  authorId: z.string().min(1),
  text: z.string().min(1),
});

export const shortageEntrySchema = z.object({
  ...entryBase,
  kind: z.literal("shortage"),
  text: z.string().min(1),
  evaluation: readinessEvaluationSchema,
  commitment: deliveryCommitmentSchema,
});

export const proposalEntrySchema = z.object({
  ...entryBase,
  kind: z.literal("proposal"),
  text: z.string().min(1).nullable(),
  proposal: alternativeProposalSchema,
});

export const planUpdatedEntrySchema = z.object({
  ...entryBase,
  kind: z.literal("plan_updated"),
  planVersion: z.number().int().positive(),
  decisions: z.array(decisionRecordSchema).min(1),
});

export const conversationEntrySchema = z.discriminatedUnion("kind", [
  messageEntrySchema,
  shortageEntrySchema,
  proposalEntrySchema,
  planUpdatedEntrySchema,
]);

export const conversationSchema = z.object({
  contractVersion: z.literal("1.1"),
  workId: z.string().min(1),
  workName: z.string().min(1),
  viewerActorId: z.string().min(1),
  agentPaused: z.boolean(),
  planVersion: z.number().int().positive(),
  actors: z.array(actorDirectoryEntrySchema),
  fronts: z.array(workFrontSchema),
  crews: z.array(crewSchema),
  entries: z.array(conversationEntrySchema),
});

export const sendMessageRequestSchema = z.object({
  text: z.string().trim().min(1).max(2000),
});

export const sendMessageResponseSchema = z.object({
  entry: messageEntrySchema,
});

export const reviewResponseSchema = z.object({
  newEntries: z.number().int().nonnegative(),
});

export type ConversationEntry = z.infer<typeof conversationEntrySchema>;
export type MessageEntry = z.infer<typeof messageEntrySchema>;
export type ShortageEntry = z.infer<typeof shortageEntrySchema>;
export type ProposalEntry = z.infer<typeof proposalEntrySchema>;
export type PlanUpdatedEntry = z.infer<typeof planUpdatedEntrySchema>;
export type Conversation = z.infer<typeof conversationSchema>;
export type SendMessageRequest = z.infer<typeof sendMessageRequestSchema>;
export type SendMessageResponse = z.infer<typeof sendMessageResponseSchema>;
export type ReviewResponse = z.infer<typeof reviewResponseSchema>;
