import { getCurrentWorksite, listDemoAccounts } from "@reagenda/db/s0";
import { connection, type NextRequest } from "next/server";
import { resolveWorksiteAdmin } from "@/lib/s0/actor-context";

export async function GET(request: NextRequest) {
  await connection();
  const resolved = await resolveWorksiteAdmin(request);
  if (!resolved.ok) {
    return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });
  }

  const { workId } = resolved.actor;

  const snapshot = await getCurrentWorksite(workId);
  if (!snapshot) {
    return Response.json(
      {
        ok: false,
        error: `La obra ${workId} aún no ha sido cargada en SQLite.`,
      },
      { status: 404 },
    );
  }

  const accounts = await listDemoAccounts();

  return Response.json({
    ok: true,
    snapshot,
    demoAccountsCount: accounts.length,
  });
}
