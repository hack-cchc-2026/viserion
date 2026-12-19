import { CASO_CERO_WORK_ID, getCurrentWorksite, listDemoAccounts } from "@reagenda/db/s0";
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const workId = searchParams.get("workId") ?? CASO_CERO_WORK_ID;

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
