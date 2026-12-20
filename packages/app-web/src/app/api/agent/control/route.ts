import { CASE_ZERO_WORK_ITEM_ID, controlAgent } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { connection, type NextRequest } from "next/server";
import { resolveWorksiteAdmin } from "@/lib/auth/api-guards";
import { agentControlRequestSchema, agentControlResponseSchema } from "@/lib/contracts/admin.schemas";

export const POST = async (request: NextRequest) => {
  await connection();
  const resolved = await resolveWorksiteAdmin(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });

  const input = agentControlRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json({ ok: false, error: "La acción sobre el agente no es válida." }, { status: 422 });
  }

  const { actorId, role, workId } = resolved.actor;
  const result = await controlAgent({
    db: prisma,
    actor: { actorId, role, workId },
    workItemId: CASE_ZERO_WORK_ITEM_ID,
    action: input.data.action,
    reason: input.data.reason,
  });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status });

  const parsed = agentControlResponseSchema.safeParse({ agentPaused: result.agentPaused, event: result.event });
  if (!parsed.success) {
    console.error("POST /api/agent/control fuera de contrato", parsed.error.issues);
    return Response.json({ ok: false, error: "La respuesta del control no tiene el formato esperado." }, { status: 500 });
  }
  return Response.json(parsed.data);
};
