import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@reagenda/db";
import type { AuditEvent, CanonicalRole } from "@reagenda/db/contracts";
import { toAuditRow } from "./records.ts";
import { nextSimulatedInstant } from "./simulated-clock.ts";

export type AgentControlAction = "pausar_agente" | "reanudar_agente";

export type AgentControlResult =
  | { ok: true; agentPaused: boolean; event: AuditEvent }
  | { ok: false; status: 403 | 404 | 409; error: string };

type ControlFailure = Extract<AgentControlResult, { ok: false }>;

class ControlRejected extends Error {
  failure: ControlFailure;

  constructor(failure: ControlFailure) {
    super(failure.error);
    this.failure = failure;
  }
}

const reject = (status: ControlFailure["status"], error: string): never => {
  throw new ControlRejected({ ok: false, status, error });
};

const CONTROL_SUMMARY: Record<AgentControlAction, (personaName: string) => string> = {
  pausar_agente: (personaName) =>
    `${personaName} pausó el agente. No se envían consultas, propuestas ni cambios mientras dure la pausa.`,
  reanudar_agente: (personaName) => `${personaName} reanudó el agente.`,
};

const ALREADY_IN_STATE: Record<AgentControlAction, string> = {
  pausar_agente: "El agente ya estaba en pausa.",
  reanudar_agente: "El agente ya estaba activo.",
};

export const controlAgent = async ({
  db,
  actor,
  workItemId,
  action,
  reason,
}: {
  db: PrismaClient;
  actor: { actorId: string; role: CanonicalRole; workId: string };
  workItemId: string;
  action: AgentControlAction;
  reason: string | null;
}): Promise<AgentControlResult> => {
  if (actor.role !== "admin") {
    return { ok: false, status: 403, error: "Solo el administrador de obra puede pausar o reanudar el agente." };
  }
  const { workId, actorId } = actor;
  const agentPaused = action === "pausar_agente";

  try {
    return await db.$transaction(async (tx) => {
      const work = await tx.work.findUnique({ where: { workId }, select: { revision: true, planVersion: true } });
      if (!work) return reject(404, `La obra ${workId} aún no ha sido cargada.`);
      const person = await tx.workActor.findUnique({ where: { workId_actorId: { workId, actorId } } });
      if (!person || person.role !== "admin") return reject(403, "No tienes acceso a esta operación.");

      const changed = await tx.work.updateMany({ where: { workId, agentPaused: !agentPaused }, data: { agentPaused } });
      if (changed.count !== 1) return reject(409, ALREADY_IN_STATE[action]);

      const occurredAt = await nextSimulatedInstant(tx, workId);
      if (!occurredAt) return reject(404, `La obra ${workId} aún no ha sido cargada.`);
      const eventId = `EVT-CONTROL-${randomUUID()}`;
      const event: AuditEvent = {
        eventId,
        workId,
        workItemId,
        proposalId: null,
        revision: work.revision,
        category: "control",
        actorId,
        role: actor.role,
        action,
        summary: CONTROL_SUMMARY[action](person.personaName),
        reason,
        occurredAt,
        evidence: {
          workId,
          revision: work.revision,
          source: "control_administracion",
          sourceRecordId: eventId,
          observedAt: occurredAt,
          receivedAt: occurredAt,
          reportedBy: actorId,
          verificationStatus: "verificado",
          validUntil: null,
        },
        resultingPlanVersion: work.planVersion,
      };
      await tx.auditEventRecord.create({ data: toAuditRow(event) });
      return { ok: true as const, agentPaused, event };
    });
  } catch (error) {
    if (error instanceof ControlRejected) return error.failure;
    throw error;
  }
};
