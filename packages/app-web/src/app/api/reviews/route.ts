import { canalProveedorDesdeEntorno, construirConversacion, crearModelo, revisarObra } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { reviewPtabDispatch, reviewSupplyRestrictions } from "@reagenda/db/s1";
import { reviewDailyProgressDeadline } from "@reagenda/db/s7";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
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

  if (resolved.actor.role !== "admin" && resolved.actor.role !== "site_manager") {
    return Response.json({ ok: false, error: "Solo administración o terreno puede iniciar una revisión." }, { status: 403 });
  }

  const { actorId, workId, role } = resolved.actor;
  const before = await countEntries(workId, actorId);
  const dispatchReview = await reviewPtabDispatch(workId);
  if (!dispatchReview.ok) return Response.json({ ok: false, error: "No se pudo revisar el despacho de P-TAB." }, { status: dispatchReview.status });
  const supplyReview = await reviewSupplyRestrictions(workId);
  if (!supplyReview.ok) return Response.json({ ok: false, error: "No se pudieron revisar las restricciones de compra y recepción." }, { status: supplyReview.status });
  const deadlineReview = await reviewDailyProgressDeadline({ workId });
  if (!deadlineReview.ok) return Response.json({ ok: false, error: "No se pudo revisar el cierre del parte diario." }, { status: deadlineReview.status });
  const modelo = crearModelo();
  if (!modelo) {
    return Response.json({ ok: false, error: "El intérprete no está configurado en el servidor." }, { status: 503 });
  }
  const result = await revisarObra({
    db: prisma,
    modelo,
    actor: { actorId, role, workId },
    usarHerramientas: true,
    // add-live-multiuser-chat 1.2: sin LEADWAY_RESPUESTAS_GUIONADAS=true se consulta a Rosa por WhatsApp.
    ...canalProveedorDesdeEntorno(),
  });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status });

  const newEntries = Math.max(0, (await countEntries(workId, actorId)) - before);
  return Response.json(reviewResponseSchema.parse({ newEntries }));
}
