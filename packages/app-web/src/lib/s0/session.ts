import { io } from "next/cache";
import { cookies } from "next/headers";
import { getDemoSessionAccount } from "@reagenda/db/s0";
import { DEMO_SESSION_COOKIE } from "./actor-context";

export async function readSession() {
  const sessionId = (await cookies()).get(DEMO_SESSION_COOKIE)?.value;
  await io();
  return { sessionId, account: await getDemoSessionAccount(sessionId) };
}
