import { prisma, type PrismaClient } from "../index";
import type { CanonicalRole } from "../contracts/v1.1";

export type DailyProgressLineInput = {
  assignmentId: string;
  executedQuantity: number;
  laborHours: number;
};

export type DailyProgressActor = { actorId: string; role: CanonicalRole; workId: string };

export type DailyProgressSummary = {
  workItemId: string;
  totalQuantity: number;
  progress: number | null;
  plannedToDate: number | null;
  plannedProgress: number | null;
  deviation: number | null;
  executedQuantity: number | null;
  remainingTotalQuantity: number | null;
  expectedConsumptionRemaining: number | null;
  dailyPlannedQuantity: number;
  dailyExecutedQuantity: number | null;
  dailyRemainingQuantity: number | null;
  reportedForDate: boolean;
  lastReportDate: string | null;
};

type DbExecutor = PrismaClient | Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];

const isDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export const getDailyProgressSummaries = async (
  workId: string,
  reportDate: string,
  db: DbExecutor = prisma,
): Promise<DailyProgressSummary[]> => {
  const workItems = await db.workItem.findMany({ where: { workId }, orderBy: { workItemId: "asc" } });
  const assignments = await db.workAssignment.findMany({
    where: { workId, isCandidate: false },
    select: { assignmentId: true, workItemId: true, date: true, plannedQuantity: true },
  });
  const requirements = await db.materialRequirement.findMany({
    where: { workId },
    select: { workItemId: true, consumptionPerUnit: true },
  });
  const entries = await db.dailyProgressEntry.findMany({
    where: { workId, reportDate: { lte: reportDate } },
    select: { reportDate: true, executedQuantity: true, assignment: { select: { workItemId: true } } },
  });

  return workItems.map((workItem) => {
    const itemAssignments = assignments.filter((assignment) => assignment.workItemId === workItem.workItemId);
    const itemEntries = entries.filter((entry) => entry.assignment.workItemId === workItem.workItemId);
    const reportedForDate = itemEntries.some((entry) => entry.reportDate === reportDate);
    const lastReportDate = itemEntries.reduce<string | null>((latest, entry) =>
      latest === null || entry.reportDate > latest ? entry.reportDate : latest, null);
    const plannedThrough = reportedForDate ? reportDate : (lastReportDate ?? reportDate);
    const plannedToDateRaw = itemAssignments
      .filter((assignment) => assignment.date <= plannedThrough)
      .reduce((total, assignment) => total + assignment.plannedQuantity, 0);
    const plannedToDate = plannedToDateRaw > 0 ? plannedToDateRaw : null;
    const plannedProgress = plannedToDate === null || workItem.totalQuantity <= 0
      ? null
      : Math.min(100, Math.round((plannedToDate / workItem.totalQuantity) * 1000) / 10);
    const executedQuantity = itemEntries.length === 0 ? null : itemEntries
      .reduce((total, entry) => total + entry.executedQuantity, 0);
    const dailyExecutedQuantity = reportedForDate ? itemEntries
      .filter((entry) => entry.reportDate === reportDate)
      .reduce((total, entry) => total + entry.executedQuantity, 0) : null;
    const dailyPlannedQuantity = itemAssignments
      .filter((assignment) => assignment.date === reportDate)
      .reduce((total, assignment) => total + assignment.plannedQuantity, 0);
    const progress = executedQuantity === null || workItem.totalQuantity <= 0
      ? null
      : Math.min(100, Math.round((executedQuantity / workItem.totalQuantity) * 1000) / 10);
    const remainingTotalQuantity = executedQuantity === null ? null : Math.max(0, workItem.totalQuantity - executedQuantity);
    const requirement = requirements.find((req) => req.workItemId === workItem.workItemId);
    const expectedConsumptionRemaining = remainingTotalQuantity === null || !requirement
      ? null
      : Math.round(remainingTotalQuantity * requirement.consumptionPerUnit * 100) / 100;

    return {
      workItemId: workItem.workItemId,
      totalQuantity: workItem.totalQuantity,
      progress,
      plannedToDate,
      plannedProgress,
      deviation: executedQuantity === null || plannedToDate === null ? null : executedQuantity - plannedToDate,
      executedQuantity,
      remainingTotalQuantity,
      expectedConsumptionRemaining,
      dailyPlannedQuantity,
      dailyExecutedQuantity,
      dailyRemainingQuantity: dailyExecutedQuantity === null ? null : dailyPlannedQuantity - dailyExecutedQuantity,
      reportedForDate,
      lastReportDate,
    };
  });
};

export const submitDailyProgress = async ({
  actor,
  reportDate,
  lines,
  db = prisma,
}: {
  actor: DailyProgressActor;
  reportDate: string;
  lines: readonly DailyProgressLineInput[];
  db?: PrismaClient;
}) => {
  if (actor.role !== "site_manager") return { ok: false, status: 403, error: "Solo terreno puede registrar el parte diario." } as const;
  if (!isDate(reportDate)) return { ok: false, status: 422, error: "La fecha del parte no es válida." } as const;
  if (lines.length === 0 || lines.some((line) => !line.assignmentId || !Number.isFinite(line.executedQuantity) ||
    !Number.isFinite(line.laborHours) || line.executedQuantity < 0 || line.laborHours < 0)) {
    return { ok: false, status: 422, error: "El parte requiere asignaciones y cantidades u horas no negativas." } as const;
  }
  if (new Set(lines.map((line) => line.assignmentId)).size !== lines.length) {
    return { ok: false, status: 422, error: "El parte repite una asignación." } as const;
  }

  return db.$transaction(async (tx) => {
    const work = await tx.work.findUnique({ where: { workId: actor.workId }, select: { planVersion: true, revision: true } });
    if (!work) return { ok: false, status: 404, error: "La obra de la sesión ya no está disponible." } as const;
    const assignments = await tx.workAssignment.findMany({
      where: { workId: actor.workId, assignmentId: { in: lines.map((line) => line.assignmentId) }, date: reportDate, isCandidate: false },
      select: { assignmentId: true, workItemId: true, plannedQuantity: true },
    });
    if (assignments.length !== lines.length) {
      return { ok: false, status: 422, error: "Una o más asignaciones no pertenecen a esta obra y jornada." } as const;
    }

    const submittedAt = new Date().toISOString();
    await tx.dailyProgressReport.upsert({
      where: { workId_reportDate: { workId: actor.workId, reportDate } },
      create: { workId: actor.workId, reportDate, authorId: actor.actorId, submittedAt },
      update: { authorId: actor.actorId, submittedAt },
    });
    await tx.dailyProgressEntry.deleteMany({ where: { workId: actor.workId, reportDate } });
    await tx.dailyProgressEntry.createMany({
      data: lines.map((line) => ({ workId: actor.workId, reportDate, ...line })),
    });

    const byWorkItem = new Map<string, DailyProgressLineInput[]>();
    for (const line of lines) {
      const assignment = assignments.find((item) => item.assignmentId === line.assignmentId)!;
      byWorkItem.set(assignment.workItemId, [...(byWorkItem.get(assignment.workItemId) ?? []), line]);
    }
    await Promise.all([...byWorkItem].map(([workItemId, itemLines]) => {
      const eventId = `EVT-PARTE-${actor.workId}-${reportDate}-${workItemId}`;
      const summary = `Parte ${reportDate}: ${itemLines.reduce((total, line) => total + line.executedQuantity, 0)} unidades ejecutadas en ${itemLines.length} asignación(es).`;
      const data = {
        workId: actor.workId,
        workItemId,
        proposalId: null,
        revision: work.revision,
        category: "control",
        actorId: actor.actorId,
        role: actor.role,
        action: "registrar_parte_diario",
        summary,
        reason: null,
        occurredAt: submittedAt,
        evidenceJson: JSON.stringify({
          workId: actor.workId,
          revision: work.revision,
          source: "parte_diario_s7",
          sourceRecordId: eventId,
          observedAt: submittedAt,
          receivedAt: submittedAt,
          reportedBy: actor.actorId,
          verificationStatus: "verificado",
          validUntil: null,
        }),
        resultingPlanVersion: work.planVersion,
      };
      return tx.auditEventRecord.upsert({ where: { eventId }, create: { eventId, ...data }, update: data });
    }));

    const summaries = await getDailyProgressSummaries(actor.workId, reportDate, tx);
    return { ok: true, reportId: `PARTE-${actor.workId}-${reportDate}`, summaries } as const;
  });
};

/**
 * Revisa el vencimiento del cierre de parte diario (HU-12 / S7):
 * - Antes de `dailyReportDeadline` o con parte ya presentado (incluso en 0 explícito) no recuerda.
 * - Tras el plazo y sin parte, emite un único aviso deduplicado por obra y jornada para terreno
 *   sin sustituir el avance desconocido por cero, respetando la pausa del agente (RN18).
 */
export const reviewDailyProgressDeadline = async ({
  workId,
  now,
  db = prisma,
}: {
  workId: string;
  now?: string;
  db?: PrismaClient;
}) => {
  return db.$transaction(async (tx) => {
    const work = await tx.work.findUnique({
      where: { workId },
      include: { actors: { where: { role: "site_manager" }, orderBy: { actorId: "asc" } } },
    });
    if (!work) return { ok: false, status: 404, outcome: "obra_desconocida" } as const;

    const currentNow = now ?? work.simulatedNow;
    const reportDate = currentNow.slice(0, 10);
    const localTime = currentNow.slice(11, 16);

    if (!isDate(reportDate) || !/^\d{2}:\d{2}$/.test(localTime)) {
      return { ok: false, status: 422, outcome: "fecha_invalida" } as const;
    }
    if (localTime < work.dailyReportDeadline) {
      return { ok: true, status: 200, outcome: "antes_del_plazo", reminded: false } as const;
    }

    const scheduled = await tx.workAssignment.findMany({
      where: { workId, date: reportDate, isCandidate: false },
      orderBy: { startTime: "asc" },
      select: { assignmentId: true, workItemId: true },
    });
    if (scheduled.length === 0) {
      return { ok: true, status: 200, outcome: "sin_asignaciones", reminded: false } as const;
    }

    const existingReport = await tx.dailyProgressReport.findUnique({
      where: { workId_reportDate: { workId, reportDate } },
      select: { reportDate: true },
    });
    if (existingReport) {
      return { ok: true, status: 200, outcome: "parte_registrado", reminded: false } as const;
    }

    const workItemId = scheduled[0].workItemId;
    if (work.agentPaused) {
      const pauseEventId = `EVT-PARTE-PAUSA-${workId}-${reportDate}`;
      await tx.auditEventRecord.upsert({
        where: { eventId: pauseEventId },
        create: {
          eventId: pauseEventId,
          workId,
          workItemId,
          proposalId: null,
          revision: work.revision,
          category: "control",
          actorId: "agente",
          role: "agent",
          action: "recordatorio_parte_bloqueado_pausa",
          summary: `No se envió el recordatorio del parte diario del ${reportDate}: el agente está en pausa.`,
          reason: "Agente en pausa (RN18).",
          occurredAt: currentNow,
          evidenceJson: JSON.stringify({
            workId,
            revision: work.revision,
            source: "motor_s7",
            sourceRecordId: pauseEventId,
            observedAt: currentNow,
            receivedAt: currentNow,
            reportedBy: "agente",
            verificationStatus: "verificado",
            validUntil: null,
          }),
          resultingPlanVersion: work.planVersion,
        },
        update: {},
      });
      return { ok: true, status: 200, outcome: "en_pausa", reminded: false } as const;
    }

    const siteManager = work.actors[0];
    if (!siteManager) {
      return { ok: false, status: 422, outcome: "sin_destinatario" } as const;
    }

    const noticeId = `AV-PARTE-${workId}-${reportDate}`;
    const existingNotice = await tx.internalNotice.findUnique({
      where: { noticeId },
      select: { noticeId: true },
    });
    if (existingNotice) {
      return { ok: true, status: 200, outcome: "ya_registrado", reminded: false } as const;
    }

    const body = `Falta el parte diario del ${reportDate} (cierre ${work.dailyReportDeadline}). El avance de hoy figura como desconocido hasta registrarlo.`;
    const notice = await tx.internalNotice.create({
      data: {
        noticeId,
        workId,
        workItemId,
        materialId: "PARTE_DIARIO",
        kind: "recordatorio_parte_diario",
        revision: work.revision,
        recipientId: siteManager.actorId,
        recipientRole: siteManager.role,
        body,
      },
    });
    await tx.auditEventRecord.upsert({
      where: { eventId: `EVT-${noticeId}` },
      create: {
        eventId: `EVT-${noticeId}`,
        workId,
        workItemId,
        proposalId: null,
        revision: work.revision,
        category: "aviso",
        actorId: "agente",
        role: "agent",
        action: "recordar_parte_diario",
        summary: body,
        reason: null,
        occurredAt: currentNow,
        evidenceJson: JSON.stringify({
          workId,
          revision: work.revision,
          source: "motor_s7",
          sourceRecordId: noticeId,
          observedAt: currentNow,
          receivedAt: currentNow,
          reportedBy: "agente",
          verificationStatus: "verificado",
          validUntil: null,
        }),
        resultingPlanVersion: work.planVersion,
      },
      update: {},
    });

    return { ok: true, status: 200, outcome: "recordatorio_registrado", reminded: true, notice } as const;
  });
};
