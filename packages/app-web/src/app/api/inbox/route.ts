import { buildInbox } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { inboxSchema } from "@/lib/contracts/inbox.schemas";

export const GET = async (request: NextRequest) => {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });

  const { actorId, workId } = resolved.actor;
  const inbox = await buildInbox({ db: prisma, workId, viewerActorId: actorId });
  if (!inbox) {
    return Response.json({ ok: false, error: `La obra ${workId} aún no ha sido cargada.` }, { status: 404 });
  }

  const parsed = inboxSchema.safeParse(inbox);
  if (!parsed.success) {
    console.error("GET /api/inbox fuera de contrato", parsed.error.issues);
    return Response.json({ ok: false, error: "La bandeja no tiene el formato esperado." }, { status: 500 });
  }
  return Response.json(parsed.data);
};
