import { z } from "zod";

export const apiErrorSchema = z.object({
  ok: z.literal(false),
  error: z.string().min(1),
});

export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
