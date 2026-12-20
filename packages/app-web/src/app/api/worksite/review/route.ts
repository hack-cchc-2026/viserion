import { reviewPtabDispatch, reviewSupplyRestrictions } from "@reagenda/db/s1";
import { reviewDailyProgressDeadline } from "@reagenda/db/s7";
import { connection, type NextRequest } from "next/server";
import { resolveWorksiteAdmin } from "@/lib/auth/api-guards";

export const POST = async (request: NextRequest) => {
  await connection();
  const resolved = await resolveWorksiteAdmin(request);
  if (!resolved.ok) {
    return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });
  }
  const dispatch = await reviewPtabDispatch(resolved.actor.workId);
  if (!dispatch.ok) return Response.json(dispatch, { status: dispatch.status });
  const supplies = await reviewSupplyRestrictions(resolved.actor.workId);
  if (!supplies.ok) return Response.json(supplies, { status: supplies.status });
  const dailyProgress = await reviewDailyProgressDeadline({ workId: resolved.actor.workId });
  return Response.json(
    { ok: dailyProgress.ok, status: dailyProgress.status, dispatch, supplies, dailyProgress },
    { status: dailyProgress.status },
  );
};
