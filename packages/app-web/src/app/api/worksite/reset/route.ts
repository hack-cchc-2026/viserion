import { CASO_CERO_WORK_ID, resetWorksite } from "@reagenda/db/s0";
import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { canonicalRoleSchema } from "@/lib/contracts/v1.1.schemas";
import { resolveWorksiteAdmin } from "@/lib/s0/actor-context";

const resetBodySchema = z.object({
  workId: z.string().min(1).default(CASO_CERO_WORK_ID),
  actorId: z.string().min(1).optional(),
  role: canonicalRoleSchema.optional(),
  reason: z.string().min(1).default("Reinicio a versión 1 para ensayo de demo"),
});

export async function POST(request: NextRequest) {
  await connection();

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Cuerpo JSON inválido." },
      { status: 400 },
    );
  }

  const parsed = resetBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return Response.json(
      {
        ok: false,
        error: "Solicitud de reinicio inválida.",
        errors: parsed.error.issues.map((issue) => ({
          rowRef: issue.path.join(".") || "body",
          reason: issue.message,
        })),
      },
      { status: 422 },
    );
  }

  const resolved = await resolveWorksiteAdmin(request, {
    actorId: parsed.data.actorId,
    role: parsed.data.role,
    workId: parsed.data.workId,
  });

  if (!resolved.ok) {
    return Response.json(
      { ok: false, error: resolved.error },
      { status: resolved.status },
    );
  }

  const result = await resetWorksite({
    workId: resolved.actor.workId,
    actorId: resolved.actor.actorId,
    role: resolved.actor.role,
    reason: parsed.data.reason,
  });

  return Response.json(result, { status: result.status });
}
