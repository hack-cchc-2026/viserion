import { buildAuditLog, CASE_ZERO_WORK_ITEM_ID } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { connection, type NextRequest } from "next/server";
import { resolveWorksiteAdmin } from "@/lib/auth/api-guards";
import { auditLogViewSchema } from "@/lib/contracts/admin.schemas";

export const GET = async (request: NextRequest) => {
  await connection();
  const resolved = await resolveWorksiteAdmin(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });

  const result = await buildAuditLog({ db: prisma, workId: resolved.actor.workId, workItemId: CASE_ZERO_WORK_ITEM_ID });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status });

  const parsed = auditLogViewSchema.safeParse(result.log);
  if (!parsed.success) {
    console.error("GET /api/audit-log fuera de contrato", parsed.error.issues);
    return Response.json({ ok: false, error: "El registro no tiene el formato esperado." }, { status: 500 });
  }
  return Response.json(parsed.data);
};
