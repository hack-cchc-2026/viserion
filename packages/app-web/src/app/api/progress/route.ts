import { submitDailyProgress } from "@reagenda/db/s7";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { dailyProgressRequestSchema, dailyProgressResponseSchema } from "@/lib/contracts/progress.schemas";

export async function POST(request: NextRequest) {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });
  const input = dailyProgressRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ ok: false, error: "El parte diario no cumple el formato esperado." }, { status: 422 });

  const result = await submitDailyProgress({
    actor: resolved.actor,
    reportDate: input.data.reportDate,
    lines: input.data.lines,
  });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status });
  return Response.json(dailyProgressResponseSchema.parse({ reportId: result.reportId, summaries: result.summaries }));
}
