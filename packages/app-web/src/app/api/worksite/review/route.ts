import { reviewPtabDispatch } from "@reagenda/db/s1";
import { connection, type NextRequest } from "next/server";
import { resolveWorksiteAdmin } from "@/lib/auth/api-guards";

export const POST = async (request: NextRequest) => {
  await connection();
  const resolved = await resolveWorksiteAdmin(request);
  if (!resolved.ok) {
    return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });
  }
  const result = await reviewPtabDispatch(resolved.actor.workId);
  return Response.json(result, { status: result.status });
};
