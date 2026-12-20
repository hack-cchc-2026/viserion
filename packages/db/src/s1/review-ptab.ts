import { prisma, type PrismaClient } from "../index";

/** El botón de revisión usa el estado persistido, no el mock del chat. */
export const reviewPtabDispatch = async (workId: string, db: PrismaClient = prisma) =>
  db.$transaction(async (tx) => {
    const work = await tx.work.findUnique({ where: { workId } });
    if (!work) return { ok: false, status: 404, outcome: "obra_desconocida" } as const;
    if (work.agentPaused) return { ok: true, status: 200, outcome: "en_pausa" } as const;

    const requirement = await tx.materialRequirement.findUnique({
      where: { workId_requirementId: { workId, requirementId: "REQ-PTAB-PLANCHAS" } },
    });
    if (!requirement || requirement.workItemId !== "P-TAB") {
      return { ok: false, status: 422, outcome: "requerimiento_desconocido" } as const;
    }
    const lines = await tx.purchaseOrderLine.findMany({
      where: { workId, materialId: requirement.materialId, orderStatus: "aprobada" },
    });
    const line = lines.find((candidate) =>
      (JSON.parse(candidate.allocationsJson) as { requirementId: string }[])
        .some((allocation) => allocation.requirementId === requirement.requirementId),
    );
    if (!line?.lineId || !line.orderId) {
      return { ok: false, status: 422, outcome: "oc_desconocida" } as const;
    }
    const confirmed = await tx.deliveryCommitmentRecord.count({
      where: { workId, lineId: line.lineId, status: "confirmado" },
    });
    if (confirmed > 0) return { ok: true, status: 200, outcome: "despacho_confirmado" } as const;

    const recipient = await tx.workActor.findFirst({ where: { workId, role: "site_manager" } });
    if (!recipient) return { ok: false, status: 422, outcome: "responsable_desconocido" } as const;
    const assignments = await tx.workAssignment.findMany({
      where: { workId, workItemId: "P-TAB", requirementId: requirement.requirementId, isCandidate: false },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
    });
    if (!assignments.length) return { ok: false, status: 422, outcome: "bloques_desconocidos" } as const;
    const noticeId = `AV-DESPACHO-${workId}-P-TAB-${requirement.materialId}-R${work.revision}`;
    const blocks = assignments.map((item) => item.aliasId ?? item.assignmentId);
    const blockList = blocks.length > 1 ? `${blocks.slice(0, -1).join(", ")} y ${blocks.at(-1)}` : blocks[0];
    const body = `${requirement.workItemId}: ${line.ordered - line.received} ${requirement.materialName.toLowerCase()} de la ${line.orderId} no tienen despacho confirmado. Afecta a los bloques ${blockList}.`;
    const notice = await tx.internalNotice.upsert({
      where: { noticeId },
      create: {
        noticeId, workId, workItemId: requirement.workItemId,
        materialId: requirement.materialId, kind: "sin_despacho_confirmado",
        revision: work.revision, recipientId: recipient.actorId, recipientRole: recipient.role,
        body,
      },
      update: {},
    });
    await tx.auditEventRecord.upsert({
      where: { eventId: `EVT-${noticeId}` },
      create: {
        eventId: `EVT-${noticeId}`, workId, workItemId: requirement.workItemId,
        proposalId: null, revision: work.revision, category: "aviso",
        actorId: "AGENTE", role: "agent", action: "avisar_despacho_sin_confirmar",
        summary: body, reason: null, occurredAt: work.simulatedNow,
        evidenceJson: JSON.stringify({
          workId, revision: work.revision, source: work.source, sourceRecordId: work.sourceRecordId,
          observedAt: work.observedAt, receivedAt: work.receivedAt, reportedBy: work.reportedBy,
          verificationStatus: work.verificationStatus, validUntil: work.validUntil,
        }),
        resultingPlanVersion: work.planVersion,
      },
      update: {},
    });
    return { ok: true, status: 200, outcome: "aviso_registrado", notice } as const;
  });
