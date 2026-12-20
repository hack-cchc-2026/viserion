import { construirConversacion, crearModelo, revisarObra } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { reviewResponseSchema } from "@/lib/contracts/conversation.schemas";

const countEntries = async (workId: string, viewerActorId: string) =>
  (await construirConversacion({ db: prisma, workId, viewerActorId }))?.entries.length ?? 0;

export const maxDuration = 30;

/** «Revisar ahora»: S3 consulta e interpreta, S1 calcula y S4 propone (coordinate-material-shortage 2.1). */
export async function POST(request: NextRequest) {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });

  const modelo = crearModelo();
  if (!modelo) {
    return Response.json({ ok: false, error: "El intérprete no está configurado en el servidor." }, { status: 503 });
  }
  const { actorId, workId, role } = resolved.actor;
  const before = await countEntries(workId, actorId);
  const result = await revisarObra({
    db: prisma,
    modelo,
    actor: { actorId, role, workId },
    usarHerramientas: true,
  });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status });

  const newEntries = Math.max(0, (await countEntries(workId, actorId)) - before);
  return Response.json(reviewResponseSchema.parse({ newEntries }));
}
