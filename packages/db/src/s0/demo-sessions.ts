import { randomUUID } from "node:crypto";
import type { CanonicalRole } from "../contracts/v1.1";
import { prisma } from "../index";

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const WEB_ROLES = ["admin", "site_manager", "warehouse", "procurement", "subcontractor"] as const satisfies readonly CanonicalRole[];
type WebRole = (typeof WEB_ROLES)[number];

function canSignIn(role: string, loginEnabled: boolean): role is WebRole {
  return loginEnabled && WEB_ROLES.includes(role as WebRole);
}

export async function createDemoSession(
  email: string,
  password: string,
  previousSessionId?: string,
  db = prisma,
) {
  return db.$transaction(async (tx) => {
    const account = await tx.demoAccount.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, password: true, role: true, loginEnabled: true, workId: true },
    });
    if (!account || account.password !== password || !canSignIn(account.role, account.loginEnabled)) {
      return null;
    }

    const now = new Date();
    if (previousSessionId) {
      await tx.demoSession.updateMany({
        where: { id: previousSessionId, revokedAt: null },
        data: { revokedAt: now },
      });
    }
    return tx.demoSession.create({
      data: {
        id: randomUUID(),
        accountId: account.id,
        workId: account.workId,
        expiresAt: new Date(now.getTime() + SESSION_DURATION_MS),
      },
      select: { id: true, expiresAt: true },
    });
  });
}

export async function getDemoSessionAccount(sessionId: string | undefined, db = prisma) {
  if (!sessionId) return null;

  const session = await db.demoSession.findUnique({
    where: { id: sessionId },
    select: {
      revokedAt: true,
      expiresAt: true,
      workId: true,
      account: {
        select: {
          actorId: true,
          role: true,
          workId: true,
          personaName: true,
          roleLabel: true,
          loginEnabled: true,
        },
      },
    },
  });
  if (!session || session.revokedAt !== null || session.expiresAt.getTime() <= Date.now()) {
    return null;
  }

  const { actorId, role, workId, personaName, roleLabel, loginEnabled } = session.account;
  if (session.workId !== workId || !canSignIn(role, loginEnabled)) return null;
  return { actorId, role, workId, personaName, roleLabel };
}

export async function revokeDemoSession(sessionId: string | undefined, db = prisma) {
  if (!sessionId) return;

  await db.demoSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export type QuickLoginAccount = {
  role: WebRole;
  email: string;
  password: string;
  personaName: string;
  roleLabel: string;
  organization: string;
};

export async function listQuickLoginAccounts(db = prisma): Promise<QuickLoginAccount[]> {
  const accounts = await db.demoAccount.findMany({
    where: { loginEnabled: true, role: { in: [...WEB_ROLES] } },
    select: { email: true, password: true, personaName: true, roleLabel: true, organization: true, role: true },
  });
  return accounts
    .sort(
      (a, b) =>
        WEB_ROLES.indexOf(a.role as WebRole) - WEB_ROLES.indexOf(b.role as WebRole) ||
        a.personaName.localeCompare(b.personaName, "es"),
    )
    .map((account) => ({ ...account, role: account.role as WebRole }));
}
