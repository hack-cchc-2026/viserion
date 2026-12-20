import { z } from "zod";
import { isoDateTimeSchema } from "./v1.1.schemas";

export const notificationKindSchema = z.enum([
  "shortage",
  "proposal",
  "daily_report_missing",
  "order_missing",
  "warehouse_notice_missing",
  "warehouse_notice_received",
  "agent_paused",
]);

export const notificationStatusSchema = z.enum([
  "short",
  "open",
  "blocked",
  "awaiting",
  "applied",
  "rejected",
  "at_risk",
  "unknown",
  "paused",
]);

export const notificationActionSchema = z.enum(["open_chat", "register_report"]);

export const notificationEvidenceSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

export const inboxNotificationSchema = z.object({
  notificationId: z.string().min(1),
  workId: z.string().min(1),
  workItemId: z.string().min(1).nullable(),
  kind: notificationKindSchema,
  status: notificationStatusSchema,
  title: z.string().min(1),
  summary: z.string().min(1),
  occurredAt: isoDateTimeSchema,
  actorName: z.string().min(1),
  pending: z.boolean(),
  evidence: z.array(notificationEvidenceSchema),
  note: z.string().min(1).nullable(),
  action: notificationActionSchema.nullable(),
});

export const inboxSchema = z.object({
  contractVersion: z.literal("1.1"),
  workId: z.string().min(1),
  agentPaused: z.boolean(),
  notifications: z.array(inboxNotificationSchema),
});

export type NotificationKind = z.infer<typeof notificationKindSchema>;
export type NotificationStatus = z.infer<typeof notificationStatusSchema>;
export type NotificationAction = z.infer<typeof notificationActionSchema>;
export type InboxNotification = z.infer<typeof inboxNotificationSchema>;
export type Inbox = z.infer<typeof inboxSchema>;
