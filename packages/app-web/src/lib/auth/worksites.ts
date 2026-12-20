import "server-only";
import { cache } from "react";
import { prisma } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import type { SessionAccount } from "./session";

export type AuthorizedWorksite = { workId: string; workName: string };

export const listAuthorizedWorksites = cache(async (account: SessionAccount): Promise<AuthorizedWorksite[]> => {
  const works = await prisma.work.findMany({
    where: { workId: account.workId },
    select: { workId: true, workName: true },
    orderBy: { workName: "asc" },
  });
  const available = await Promise.all(works.map(async (work) => ((await getCurrentWorksite(work.workId)) ? work : null)));
  return available.filter((work): work is AuthorizedWorksite => work !== null);
});
