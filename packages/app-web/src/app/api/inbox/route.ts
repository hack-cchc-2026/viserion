import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { inboxSchema } from "@/lib/contracts/inbox.schemas";
import { buildWorksiteInbox } from "@/lib/s4/decision-service";

/** Bandeja de la obra reconstruida desde SQLite (S1 + S4 · coordinate-material-shortage 2.2). */
export async function GET(request: NextRequest) {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) {
    return Response.json(
      { ok: false, error: resolved.error },
      { status: resolved.status },
    );
  }

  const inbox = await buildWorksiteInbox({ workId: resolved.actor.workId });
  if (!inbox) {
    return Response.json(
      {
        ok: false,
        error: `La obra ${resolved.actor.workId} aún no ha sido cargada.`,
      },
      { status: 404 },
    );
  }

  const parsed = inboxSchema.safeParse(inbox);
  if (!parsed.success) {
    console.error("GET /api/inbox fuera de contrato", parsed.error.issues);
    return Response.json(
      { ok: false, error: "La bandeja no tiene el formato esperado." },
      { status: 500 },
    );
  }

  return Response.json(parsed.data);
}
