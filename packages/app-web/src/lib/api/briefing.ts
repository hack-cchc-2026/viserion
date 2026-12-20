import { parseJsonEventStream, uiMessageChunkSchema } from "ai";
import { API_MOCKS_ENABLED, ApiError, request } from "./http";
import { API_ROUTES } from "./routes";
import { apiErrorSchema } from "@/lib/contracts/api-error.schemas";
import {
  briefingSchema,
  reviewEndSchema,
  reviewStepSchema,
  type ReviewEnd,
  type ReviewStep,
} from "@/lib/contracts/briefing.schemas";

export function getBriefing() {
  return request(API_ROUTES.briefing, briefingSchema);
}

export type ReviewEvent = { step: ReviewStep } | { end: ReviewEnd };

/**
 * Pide una revisión y entrega sus pasos a medida que ocurren (present-site-manager-briefing 3.2).
 * Lee el flujo de mensajes del AI SDK con su propio lector y valida cada parte con el contrato.
 */
export async function* reviewWithSteps(origin: "entry" | "manual"): AsyncGenerator<ReviewEvent> {
  if (API_MOCKS_ENABLED) {
    const { mockReviewSteps } = await import("./mock/briefing");
    yield* mockReviewSteps();
    return;
  }
  let response: Response;
  try {
    response = await fetch(API_ROUTES.briefingReview, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ origin }),
    });
  } catch {
    throw new ApiError(0, "No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.");
  }
  if (!response.ok || !response.body) {
    const error = apiErrorSchema.safeParse(await response.json().catch(() => null));
    throw new ApiError(response.status, error.success ? error.data.error : "No pude iniciar la revisión.");
  }

  const reader = parseJsonEventStream({ stream: response.body, schema: uiMessageChunkSchema }).getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      if (!value.success) continue;
      const chunk = value.value;
      if (chunk.type === "data-paso") {
        const step = reviewStepSchema.safeParse(chunk.data);
        if (step.success) yield { step: step.data };
      } else if (chunk.type === "data-fin") {
        const end = reviewEndSchema.safeParse(chunk.data);
        if (end.success) yield { end: end.data };
      } else if (chunk.type === "error") {
        yield { end: { ok: false, error: chunk.errorText } };
      }
    }
  } finally {
    reader.releaseLock();
  }
}
