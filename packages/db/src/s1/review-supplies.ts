import { prisma, type PrismaClient } from "../index";
import { getCurrentWorksite } from "../s0/worksite-service";

type SupplyNotice = {
  workId: string;
  workItemId: string;
  materialId: string;
  revision: number;
  kind: "sin_oc" | "sin_aviso_recepcion";
  recipientId: string;
  recipientRole: string;
  body: string;
  occurredAt: string;
};

const datePlusDays = (date: string, days: number) => {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};

const amountFor = (snapshot: NonNullable<Awaited<ReturnType<typeof getCurrentWorksite>>>, requirementId: string) =>
  snapshot.plan
    .filter((assignment) => assignment.requirementId === requirementId)
    .reduce((total, assignment) => total + assignment.plannedQuantity *
      (snapshot.requirements.find((item) => item.requirementId === requirementId)?.consumptionPerUnit ?? 1), 0);

const deduplicatedNotice = async (notice: SupplyNotice, db: PrismaClient) => db.$transaction(async (tx) => {
  const work = await tx.work.findUnique({ where: { workId: notice.workId } });
  if (!work) return "obra_desconocida" as const;
  if (work.agentPaused) return "en_pausa" as const;

  const noticeId = `AV-${notice.kind}-${notice.workId}-${notice.workItemId}-${notice.materialId}-R${notice.revision}`;
  const existing = await tx.internalNotice.findUnique({ where: { noticeId }, select: { noticeId: true } });
  if (existing) return "ya_registrado" as const;
  // Revisión de Oscar para Nico (S2) y Seba: `Work.revision` también sube con decisiones y respuestas del
  // proveedor, no solo con datos nuevos. Si la misma restricción ya se avisó en este ciclo (mismo tipo,
  // partida, material y texto, con su cantidad y fecha límite), no se repite. El reinicio de la obra borra
  // los avisos, y un cambio de cantidad o fecha cambia el texto y sí genera un aviso nuevo.
  const sameRestriction = await tx.internalNotice.findFirst({
    where: {
      workId: notice.workId,
      kind: notice.kind,
      workItemId: notice.workItemId,
      materialId: notice.materialId,
      body: notice.body,
    },
    select: { noticeId: true },
  });
  if (sameRestriction) return "ya_registrado" as const;
  const record = await tx.internalNotice.upsert({
    where: { noticeId },
    create: {
      noticeId,
      workId: notice.workId,
      workItemId: notice.workItemId,
      materialId: notice.materialId,
      kind: notice.kind,
      revision: notice.revision,
      recipientId: notice.recipientId,
      recipientRole: notice.recipientRole,
      body: notice.body,
    },
    update: {},
  });
  await tx.auditEventRecord.upsert({
    where: { eventId: `EVT-${noticeId}` },
    create: {
      eventId: `EVT-${noticeId}`,
      workId: notice.workId,
      workItemId: notice.workItemId,
      proposalId: null,
      revision: notice.revision,
      category: "aviso",
      actorId: "AGENTE",
      role: "agent",
      action: `avisar_${notice.kind}`,
      summary: notice.body,
      reason: null,
      occurredAt: notice.occurredAt,
      evidenceJson: JSON.stringify({ source: "motor_reglas_s1", revision: notice.revision }),
      resultingPlanVersion: work.planVersion,
    },
    update: {},
  });
  return record.noticeId === noticeId ? "aviso_registrado" as const : "ya_registrado" as const;
});

const askForResponsible = async (
  workId: string,
  workItemId: string,
  materialId: string,
  revision: number,
  occurredAt: string,
  planVersion: number,
  db: PrismaClient,
) => {
  const work = await db.work.findUnique({ where: { workId }, select: { agentPaused: true } });
  if (!work || work.agentPaused) return;
  const eventId = `EVT-ACLARAR-RESP-${workId}-${workItemId}-${materialId}-R${revision}`;
  await db.auditEventRecord.upsert({
    where: { eventId },
    create: {
      eventId,
      workId,
      workItemId,
      proposalId: null,
      revision,
      category: "consulta",
      actorId: "AGENTE",
      role: "agent",
      action: "solicitar_aclaracion_interna",
      summary: `No identifiqué quién debe resolver la restricción de ${workItemId} para ${materialId}.`,
      reason: "¿Quién es la persona responsable de esta restricción?",
      occurredAt,
      evidenceJson: JSON.stringify({ source: "motor_reglas_s1", revision }),
      resultingPlanVersion: planVersion,
    },
    update: {},
  });
};

/** Revisa OC propia y avisos de recepción usando solo la obra persistida en SQLite. */
export const reviewSupplyRestrictions = async (workId: string, db: PrismaClient = prisma) => {
  const snapshot = await getCurrentWorksite(workId, db);
  if (!snapshot) return { ok: false, status: 404, outcome: "obra_desconocida" } as const;
  if (snapshot.control.agentPaused) return { ok: true, status: 200, outcome: "en_pausa", notices: 0 } as const;

  const today = snapshot.simulatedNow.slice(0, 10);
  const firstAssignment = (requirementId: string) => [...snapshot.plan
    .filter((assignment) => assignment.requirementId === requirementId)]
    .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`))[0];
  const confirmedNotices = await db.internalNotice.findMany({
    where: { workId, kind: "aviso_recepcion_confirmado", revision: snapshot.revision },
    select: { workItemId: true, materialId: true },
  });
  const confirmedNoticeKeys = new Set(confirmedNotices.map(({ workItemId, materialId }) => `${workItemId}:${materialId}`));
  const unassigned: Array<{ workItemId: string; materialId: string }> = [];

  const missingOrders = snapshot.requirements.flatMap((requirement): SupplyNotice[] => {
    if (requirement.suppliedBy !== "constructora") return [];
    const first = firstAssignment(requirement.requirementId);
    if (!first || datePlusDays(today, snapshot.control.anticipationDays) < first.date) return [];
    const hasOrder = snapshot.purchaseOrderLines.some((line) => line.orderStatus !== "sin_oc" &&
      line.allocations.some((allocation) => allocation.requirementId === requirement.requirementId));
    if (hasOrder) return [];
    const owner = snapshot.actors.find((actor) => actor.role === "procurement");
    if (!owner) {
      unassigned.push({ workItemId: requirement.workItemId, materialId: requirement.materialId });
      return [];
    }
    const quantity = amountFor(snapshot, requirement.requirementId);
    return [{
      workId, workItemId: requirement.workItemId, materialId: requirement.materialId,
      revision: snapshot.revision, kind: "sin_oc", recipientId: owner.actorId, recipientRole: owner.role,
      body: `${requirement.workItemId}: faltan OC propias para ${quantity} ${requirement.unit} de ${requirement.materialName}. Fecha límite: ${first.date} ${first.startTime}.`,
      occurredAt: snapshot.simulatedNow,
    }];
  });

  const missingReceipts = snapshot.requirements.flatMap((requirement): SupplyNotice[] => {
    if (requirement.suppliedBy !== "subcontratista") return [];
    const first = firstAssignment(requirement.requirementId);
    if (!first || datePlusDays(today, snapshot.control.receiptNoticeDays) < first.date) return [];
    const hasConfirmedNotice = confirmedNoticeKeys.has(`${requirement.workItemId}:${requirement.materialId}`);
    if (hasConfirmedNotice) return [];
    const crew = snapshot.crews.find((item) => item.crewId === first.crewId);
    const owner = snapshot.actors.find((actor) => actor.actorId === crew?.ownerActorId);
    if (!owner) {
      unassigned.push({ workItemId: requirement.workItemId, materialId: requirement.materialId });
      return [];
    }
    const quantity = amountFor(snapshot, requirement.requirementId);
    return [{
      workId, workItemId: requirement.workItemId, materialId: requirement.materialId,
      revision: snapshot.revision, kind: "sin_aviso_recepcion", recipientId: owner.actorId, recipientRole: owner.role,
      body: `${requirement.workItemId}: bodega necesita el aviso de llegada de ${quantity} ${requirement.unit} de ${requirement.materialName} antes del bloque ${first.date} ${first.startTime}.`,
      occurredAt: snapshot.simulatedNow,
    }];
  });

  await Promise.all(unassigned.map(({ workItemId, materialId }) =>
    askForResponsible(workId, workItemId, materialId, snapshot.revision, snapshot.simulatedNow, snapshot.planVersion, db)));
  const results = await Promise.all([...missingOrders, ...missingReceipts].map((notice) => deduplicatedNotice(notice, db)));
  return { ok: true, status: 200, outcome: "revisado", notices: results.filter((item) => item === "aviso_registrado").length } as const;
};
