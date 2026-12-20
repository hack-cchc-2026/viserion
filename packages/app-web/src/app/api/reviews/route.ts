import { construirConversacion, crearModelo, revisarPreventivamente } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { reviewDailyProgressDeadline } from "@reagenda/db/s7";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { canReviewWorksite } from "@/lib/auth/can-review-worksite";
import { reviewResponseSchema } from "@/lib/contracts/conversation.schemas";

const countEntries = async (workId: string, viewerActorId: string) => {
  const conversation = await construirConversacion({ db: prisma, workId, viewerActorId });
  if (!conversation) return 0;
  const [ownNotices, allNotices] = await Promise.all([
    prisma.internalNotice.count({ where: { workId, recipientId: viewerActorId } }),
    prisma.internalNotice.count({ where: { workId } }),
  ]);
  return conversation.entries.length - ownNotices + allNotices;
};

export const maxDuration = 30;

/** «Revisar ahora»: S3 consulta e interpreta, S1 calcula y S4 propone (coordinate-material-shortage 2.1). */
export async function POST(request: NextRequest) {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });

  if (!canReviewWorksite(resolved.actor.role)) {
    return Response.json({ ok: false, error: "Solo administración o terreno puede iniciar una revisión." }, { status: 403 });
  }

  const { actorId, workId, role } = resolved.actor;
  const before = await countEntries(workId, actorId);
  const deadlineReview = await reviewDailyProgressDeadline({ workId });
  if (!deadlineReview.ok) return Response.json({ ok: false, error: "No se pudo revisar el cierre del parte diario." }, { status: deadlineReview.status });
  const modelo = crearModelo();
  if (!modelo) {
    return Response.json({ ok: false, error: "El intérprete no está configurado en el servidor." }, { status: 503 });
  }
  const result = await revisarPreventivamente({
    db: prisma,
    modelo,
    actor: { actorId, role, workId },
    // present-site-manager-briefing 2.1: queda registrado como revisión pedida a mano.
    origin: "manual",
  });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status });

  const newEntries = Math.max(0, (await countEntries(workId, actorId)) - before);
  return Response.json(reviewResponseSchema.parse({ newEntries }));
}
