import { randomUUID } from "node:crypto";
import { prisma } from "../index";

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

function canSignIn(role: string, loginEnabled: boolean): role is "admin" | "site_manager" {
  return loginEnabled && (role === "admin" || role === "site_manager");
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
