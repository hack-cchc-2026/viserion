import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { getDemoSessionAccount } from "@reagenda/db/s0";

export const DEMO_SESSION_COOKIE = "leadway_session";

export const readSession = cache(async () => {
  const sessionId = (await cookies()).get(DEMO_SESSION_COOKIE)?.value;
  await io();
  return { sessionId, account: await getDemoSessionAccount(sessionId) };
});

export type SessionAccount = NonNullable<Awaited<ReturnType<typeof readSession>>["account"]>;
