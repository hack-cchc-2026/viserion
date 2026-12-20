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

// add-live-multiuser-chat 3.3 (design.md decisión 6): solicitud de conformidad al subcontratista dueño
// de la cuadrilla. `canAct` lo calcula el servidor con la sesión y el estado de la propuesta.
export const CONFORMITY_STATUS_VALUES = ["pendiente", "confirmada", "declinada", "vencida"] as const;

export const conformityRequestEntrySchema = z.object({
  ...entryBase,
  kind: z.literal("conformity_request"),
  text: z.string().min(1),
  proposalId: z.string().min(1),
  workItemId: z.string().min(1),
  frontId: z.string().min(1).nullable(),
  frontName: z.string().min(1),
  ownerActorId: z.string().min(1),
  blocks: z
    .array(
      z.object({
        assignmentId: z.string().min(1),
        aliasId: z.string().min(1).nullable(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
      }),
    )
    .min(1),
  status: z.enum(CONFORMITY_STATUS_VALUES),
  canAct: z.boolean(),
});

export const conversationEntrySchema = z.discriminatedUnion("kind", [
  messageEntrySchema,
  shortageEntrySchema,
  proposalEntrySchema,
  planUpdatedEntrySchema,
  conformityRequestEntrySchema,
]);

export const conversationSchema = z.object({
  contractVersion: z.literal("1.1"),
  workId: z.string().min(1),
  workName: z.string().min(1),
  viewerActorId: z.string().min(1),
  agentPaused: z.boolean(),
  // add-live-multiuser-chat 4.1: hay una consulta al proveedor de la revisión vigente sin respuesta aceptada.
  // Opcional para no romper los datos de prueba; ausente equivale a false.
  awaitingSupplierReply: z.boolean().optional(),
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

export const reviewRequestSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("synchronize"), workId: z.string().min(1) }).strict(),
  z.object({ mode: z.literal("full") }).strict(),
]);

export const reviewSyncResponseSchema = z.object({
  workId: z.string().min(1),
  revision: z.number().int().nonnegative(),
  planVersion: z.number().int().positive(),
  agentPaused: z.boolean(),
  evaluatedRevision: z.number().int().nonnegative(),
  evaluatedPlanVersion: z.number().int().positive(),
  isCurrent: z.boolean(),
  evaluations: z.array(readinessEvaluationSchema),
});

export type ConversationEntry = z.infer<typeof conversationEntrySchema>;
export type MessageEntry = z.infer<typeof messageEntrySchema>;
export type ShortageEntry = z.infer<typeof shortageEntrySchema>;
export type ProposalEntry = z.infer<typeof proposalEntrySchema>;
export type PlanUpdatedEntry = z.infer<typeof planUpdatedEntrySchema>;
export type ConformityRequestEntry = z.infer<typeof conformityRequestEntrySchema>;
export type Conversation = z.infer<typeof conversationSchema>;
export type SendMessageRequest = z.infer<typeof sendMessageRequestSchema>;
export type SendMessageResponse = z.infer<typeof sendMessageResponseSchema>;
export type ReviewResponse = z.infer<typeof reviewResponseSchema>;
export type ReviewSyncResponse = z.infer<typeof reviewSyncResponseSchema>;
