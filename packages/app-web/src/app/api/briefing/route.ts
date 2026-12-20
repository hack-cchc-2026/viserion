import { construirInforme } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { canReviewWorksite } from "@/lib/auth/can-review-worksite";
import { isReviewRunning } from "@/lib/briefing/review-runner";
import { briefingSchema } from "@/lib/contracts/briefing.schemas";
import { loadWorkItemCards } from "@/lib/worksite/work-item-cards";

/**
 * Informe de Leadway para la vista de la obra (present-site-manager-briefing 3.2, GET /api/briefing).
 * Siempre con el actor y la obra de la sesión. Solo lee: nunca dispara la revisión.
 */
export async function GET(request: NextRequest) {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });
  const { actorId, role, workId } = resolved.actor;

  const snapshot = await getCurrentWorksite(workId, prisma);
  if (!snapshot) return Response.json({ ok: false, error: "La obra no existe." }, { status: 404 });
  const cards = await loadWorkItemCards(snapshot);
  const informe = await construirInforme({
    db: prisma,
    workId,
    viewer: { actorId, role },
    partidas: cards.map(({ workItemId, status, shortage }) => ({ workItemId, status, shortage })),
  });
  if (!informe) return Response.json({ ok: false, error: "La obra no existe." }, { status: 404 });

  return Response.json(
    briefingSchema.parse({
      ...informe,
      status: isReviewRunning(workId) && informe.status !== "pausado" ? "revisando" : informe.status,
      canReview: canReviewWorksite(role),
    }),
  );
}
