import "server-only";
import { io } from "next/cache";
import { listQuickLoginAccounts, type QuickLoginAccount } from "@reagenda/db/s0";
import { isDemoLoginEnabled } from "./demo-login-flag";

export type { QuickLoginAccount };

export async function readQuickLoginAccounts(): Promise<QuickLoginAccount[]> {
  await io();
  if (!isDemoLoginEnabled()) return [];
  try {
    return await listQuickLoginAccounts();
  } catch {
    return [];
  }
}
