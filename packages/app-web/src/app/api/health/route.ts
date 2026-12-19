import { prisma } from "@reagenda/db";
import { connection } from "next/server";

export async function GET() {
  await connection();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ ok: true, db: "sqlite" });
  } catch {
    return Response.json({ ok: false, db: "sqlite" }, { status: 503 });
  }
}
