import "server-only";
import { redirect } from "next/navigation";
import { SIGNED_OUT_PATH } from "./paths";
import { readSession, type SessionAccount } from "./session";

export async function requireSession(): Promise<SessionAccount> {
  const { account } = await readSession();
  if (!account) redirect(SIGNED_OUT_PATH);
  return account;
}
