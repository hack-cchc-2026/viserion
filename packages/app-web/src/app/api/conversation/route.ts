import { construirConversacion } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { conversationSchema } from "@/lib/contracts/conversation.schemas";

/** Chat de la obra reconstruido desde SQLite (S3 · coordinate-material-shortage 2.1). */
export async function GET(request: NextRequest) {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });

  const { actorId, workId } = resolved.actor;
  const conversation = await construirConversacion({ db: prisma, workId, viewerActorId: actorId });
  if (!conversation) {
    return Response.json({ ok: false, error: `La obra ${workId} aún no ha sido cargada.` }, { status: 404 });
  }
  // El contrato de la pantalla se valida también en el servidor: un desvío es un error nuestro.
  const parsed = conversationSchema.safeParse(conversation);
  if (!parsed.success) {
    console.error("GET /api/conversation fuera de contrato", parsed.error.issues);
    return Response.json({ ok: false, error: "La conversación no tiene el formato esperado." }, { status: 500 });
  }
  return Response.json(parsed.data);
}
