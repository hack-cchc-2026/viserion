import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { after, connection, type NextRequest } from "next/server";
import { z } from "zod";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { canReviewWorksite } from "@/lib/auth/can-review-worksite";
import { followReview, startReview } from "@/lib/briefing/review-runner";

export const maxDuration = 60;

const bodySchema = z.object({ origin: z.enum(["entry", "manual"]) });

/**
 * Revisión con avance en vivo (present-site-manager-briefing 3.2, POST /api/briefing/review).
 * Transmite `data-paso` con cada paso real y `data-fin` al cerrar; nunca resultados de herramientas.
 * 409 si el agente está en pausa o ya hay una revisión en curso para la obra.
 */
export async function POST(request: NextRequest) {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });
  if (!canReviewWorksite(resolved.actor.role)) {
    return Response.json({ ok: false, error: "Solo administración o terreno puede iniciar una revisión." }, { status: 403 });
  }
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ ok: false, error: "Solicitud de revisión inválida." }, { status: 422 });

  const { actorId, role, workId } = resolved.actor;
  const started = await startReview({ actorId, role, workId }, body.data.origin);
  if (!started.ok) return Response.json({ ok: false, error: started.error }, { status: started.status });
  // La revisión termina aunque el cliente cierre la pestaña.
  after(() => started.run.done.then(() => undefined));

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      writer.write({ type: "start" });
      for await (const event of followReview(started.run)) {
        if ("step" in event) writer.write({ type: "data-paso", data: event.step });
        else writer.write({ type: "data-fin", data: event.end });
      }
      writer.write({ type: "finish" });
    },
    onError: () => "No pude terminar la revisión. No cambié nada del plan.",
  });
  return createUIMessageStreamResponse({ stream });
}
