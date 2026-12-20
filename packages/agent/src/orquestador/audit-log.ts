import type { PrismaClient } from "@reagenda/db";
import type { ActorDirectoryEntry, AuditLogResponse, CanonicalRole } from "@reagenda/db/contracts";
import { toAuditEvent } from "./records.ts";

export type AuditLogView = AuditLogResponse & { workName: string; actors: ActorDirectoryEntry[] };

export type AuditLogResult = { ok: true; log: AuditLogView } | { ok: false; status: 404; error: string };

export const buildAuditLog = async ({
  db,
  workId,
  workItemId,
}: {
  db: PrismaClient;
  workId: string;
  workItemId: string;
}): Promise<AuditLogResult> => {
  const work = await db.work.findUnique({ where: { workId }, include: { actors: { orderBy: { actorId: "asc" } } } });
  if (!work) return { ok: false, status: 404, error: `La obra ${workId} aún no ha sido cargada.` };

  const rows = await db.auditEventRecord.findMany({ where: { workId, workItemId }, orderBy: { createdAt: "asc" } });
  if (!rows.length) return { ok: false, status: 404, error: `Todavía no hay registro de ${workItemId}.` };

  const events = rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => Date.parse(left.row.occurredAt) - Date.parse(right.row.occurredAt) || left.index - right.index)
    .map(({ row }) => toAuditEvent(row));

  return {
    ok: true,
    log: {
      contractVersion: "1.1",
      workId: work.workId,
      workName: work.workName,
      workItemId,
      currentPlanVersion: work.planVersion,
      agentPaused: work.agentPaused,
      actors: work.actors.map((actor) => ({
        actorId: actor.actorId,
        role: actor.role as CanonicalRole,
        roleLabel: actor.roleLabel,
        personaName: actor.personaName,
        organization: actor.organization,
      })),
      events,
    },
  };
};
