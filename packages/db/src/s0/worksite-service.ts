import {
  CANONICAL_ROLES,
  CONTRACT_VERSION,
  type ActorDirectoryEntry,
  type CanonicalRole,
  type Crew,
  type InventoryRecord,
  type LoadWorksiteResponse,
  type MaterialRequirement,
  type OrderAllocation,
  type OrderStatus,
  type PurchaseOrderLine,
  type Receipt,
  type ResetWorksiteRequest,
  type ResetWorksiteResponse,
  type ShiftBlockConfig,
  type StockReservation,
  type SuppliedBy,
  type VerificationStatus,
  type WorkAssignment,
  type WorkFront,
  type WorkItem,
  type WorksiteSnapshot,
} from "../contracts/v1.1";
import type { Prisma, PrismaClient } from "../generated/prisma/client";
import { prisma } from "../index";
import {
  CASO_CERO_SIMULATED_NOW,
  CASO_CERO_WORK_ID,
  loadCasoCeroFromCsvDir,
} from "./caso-cero-csv";
import { seedDemoAccounts } from "./demo-accounts";

export interface ValidationIssue {
  rowRef: string;
  reason: string;
}

export interface ActorContext {
  actorId: string;
  role: CanonicalRole;
  workId?: string;
}

export interface ServiceFailure {
  ok: false;
  status: 403 | 404 | 422;
  error: string;
  errors?: ValidationIssue[];
}

export type LoadWorksiteResult =
  | (LoadWorksiteResponse & { status: 200; actorId: string })
  | ServiceFailure;

export type ResetWorksiteResult =
  | (ResetWorksiteResponse & { status: 200; actorId: string })
  | ServiceFailure;

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const localTimeRegex = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

/**
 * Validación determinista de entradas v1.1 (S0 · worksite-inputs).
 * Comprueba pertenencia a la misma obra (HU-1), unidades compatibles,
 * bloques válidos, cantidades no negativas y origen exclusivo de recepciones.
 */
export function validateWorksiteSnapshot(
  snapshot: WorksiteSnapshot,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const workId = snapshot.workId;

  if (!workId) {
    issues.push({ rowRef: "workId", reason: "workId es obligatorio" });
  }
  if (snapshot.evidence.workId !== workId) {
    issues.push({
      rowRef: "evidence",
      reason: `Evidencia apunta a otra obra (${snapshot.evidence.workId} != ${workId})`,
    });
  }
  if (snapshot.control.workId !== workId) {
    issues.push({
      rowRef: "control",
      reason: `Control de obra apunta a otra obra (${snapshot.control.workId} != ${workId})`,
    });
  }

  const workItemIds = new Set<string>();
  snapshot.workItems.forEach((item, index) => {
    const rowRef = `workItems[${index}](${item.workItemId})`;
    if (item.workId !== workId) {
      issues.push({
        rowRef,
        reason: `Partida apunta a otra obra (${item.workId})`,
      });
    }
    if (!(item.totalQuantity > 0)) {
      issues.push({
        rowRef,
        reason: "totalQuantity de la partida debe ser positivo",
      });
    }
    workItemIds.add(item.workItemId);
  });

  const frontIds = new Set<string>();
  snapshot.fronts.forEach((front, index) => {
    const rowRef = `fronts[${index}](${front.frontId})`;
    if (front.workId !== workId) {
      issues.push({
        rowRef,
        reason: `Frente apunta a otra obra (${front.workId})`,
      });
    }
    frontIds.add(front.frontId);
  });

  const crewIds = new Set<string>();
  snapshot.crews.forEach((crew, index) => {
    const rowRef = `crews[${index}](${crew.crewId})`;
    if (crew.workId !== workId) {
      issues.push({
        rowRef,
        reason: `Cuadrilla apunta a otra obra (${crew.workId})`,
      });
    }
    crewIds.add(crew.crewId);
  });

  const requirementMap = new Map<string, MaterialRequirement>();
  snapshot.requirements.forEach((req, index) => {
    const rowRef = `requirements[${index}](${req.requirementId})`;
    if (req.workId !== workId) {
      issues.push({
        rowRef,
        reason: `Requerimiento apunta a otra obra (${req.workId})`,
      });
    }
    if (!workItemIds.has(req.workItemId)) {
      issues.push({
        rowRef,
        reason: `Partida referenciada no existe: ${req.workItemId}`,
      });
    }
    if (!(req.consumptionPerUnit > 0)) {
      issues.push({
        rowRef,
        reason: "consumptionPerUnit debe ser positivo",
      });
    }
    requirementMap.set(req.requirementId, req);
  });

  const validateAssignmentList = (
    list: WorkAssignment[],
    collectionName: "plan" | "candidateActivities",
  ) => {
    list.forEach((assignment, index) => {
      const rowRef = `${collectionName}[${index}](${assignment.assignmentId})`;
      if (assignment.workId !== workId) {
        issues.push({
          rowRef,
          reason: `Asignación apunta a otra obra (${assignment.workId})`,
        });
      }
      if (!workItemIds.has(assignment.workItemId)) {
        issues.push({
          rowRef,
          reason: `workItemId inexistente: ${assignment.workItemId}`,
        });
      }
      if (!requirementMap.has(assignment.requirementId)) {
        issues.push({
          rowRef,
          reason: `requirementId inexistente: ${assignment.requirementId}`,
        });
      }
      if (!frontIds.has(assignment.frontId)) {
        issues.push({
          rowRef,
          reason: `frontId inexistente: ${assignment.frontId}`,
        });
      }
      if (!crewIds.has(assignment.crewId)) {
        issues.push({
          rowRef,
          reason: `crewId inexistente: ${assignment.crewId}`,
        });
      }
      if (!isoDateRegex.test(assignment.date)) {
        issues.push({ rowRef, reason: `Fecha inválida: ${assignment.date}` });
      }
      if (
        !localTimeRegex.test(assignment.startTime) ||
        !localTimeRegex.test(assignment.endTime) ||
        assignment.startTime >= assignment.endTime
      ) {
        issues.push({
          rowRef,
          reason: `Bloque horario inválido (${assignment.startTime}–${assignment.endTime})`,
        });
      }
      if (assignment.plannedQuantity < 0) {
        issues.push({
          rowRef,
          reason: "plannedQuantity no puede ser negativo",
        });
      }
    });
  };

  validateAssignmentList(snapshot.plan, "plan");
  validateAssignmentList(snapshot.candidateActivities, "candidateActivities");

  const lineById = new Map<string, PurchaseOrderLine>();
  snapshot.purchaseOrderLines.forEach((line, index) => {
    const rowRef = `purchaseOrderLines[${index}](${line.lineId ?? line.materialId})`;
    if (line.workId !== workId) {
      issues.push({
        rowRef,
        reason: `Línea de OC apunta a otra obra (${line.workId})`,
      });
    }
    if (line.orderStatus === "sin_oc" && line.lineId !== null) {
      issues.push({
        rowRef,
        reason: "Sin OC no debe inventarse lineId",
      });
    }
    if (line.ordered < 0 || line.received < 0) {
      issues.push({
        rowRef,
        reason: "ordered y received no pueden ser negativos",
      });
    }
    let allocated = 0;
    for (const alloc of line.allocations) {
      const req = requirementMap.get(alloc.requirementId);
      if (!req) {
        issues.push({
          rowRef,
          reason: `Asignación de OC apunta a requerimiento inexistente: ${alloc.requirementId}`,
        });
      } else if (req.materialId !== line.materialId || req.suppliedBy !== "constructora") {
        issues.push({
          rowRef,
          reason: `La línea de compra propia no corresponde al material o suministrador del requerimiento ${req.requirementId}`,
        });
      } else if (req.unit !== line.unit) {
        issues.push({
          rowRef,
          reason: `Unidad incompatible entre línea OC (${line.unit}) y requerimiento (${req.unit})`,
        });
      }
      allocated += alloc.quantity;
    }
    if (allocated > line.ordered) {
      issues.push({
        rowRef,
        reason: `Distribución de OC (${allocated}) excede lo comprado (${line.ordered})`,
      });
    }
    if (line.lineId) {
      lineById.set(line.lineId, line);
    }
  });

  const seenDeliveries = new Set<string>();
  snapshot.receipts.forEach((receipt, index) => {
    const rowRef = `receipts[${index}](${receipt.deliveryId})`;
    if (receipt.workId !== workId) {
      issues.push({
        rowRef,
        reason: `Recepción apunta a otra obra (${receipt.workId})`,
      });
    }
    if (seenDeliveries.has(receipt.deliveryId)) {
      issues.push({
        rowRef,
        reason: `Guía duplicada en la carga: ${receipt.deliveryId}`,
      });
    }
    seenDeliveries.add(receipt.deliveryId);

    const hasLine = receipt.lineId !== null;
    const hasNotice = receipt.noticeId !== null;
    if (hasLine === hasNotice) {
      issues.push({
        rowRef,
        reason:
          "Origen inválido: cada recepción exige exactamente lineId o noticeId (XOR)",
      });
    }
    if (receipt.lineId !== null) {
      const line = lineById.get(receipt.lineId);
      if (!line) {
        issues.push({
          rowRef,
          reason: `lineId de recepción no existe en la obra: ${receipt.lineId}`,
        });
      } else {
        if (line.materialId !== receipt.materialId) {
          issues.push({
            rowRef,
            reason: `Material de recepción (${receipt.materialId}) no coincide con la línea OC (${line.materialId})`,
          });
        }
        if (line.unit !== receipt.unit) {
          issues.push({
            rowRef,
            reason: `Unidad incompatible en recepción (${receipt.unit} != ${line.unit})`,
          });
        }
      }
    }
    if (!(receipt.quantity > 0)) {
      issues.push({
        rowRef,
        reason: "La cantidad recibida debe ser positiva",
      });
    }
  });

  snapshot.inventory.forEach((inv, index) => {
    const rowRef = `inventory[${index}](${inv.materialId})`;
    if (inv.workId !== workId) {
      issues.push({
        rowRef,
        reason: `Inventario apunta a otra obra (${inv.workId})`,
      });
    }
    if (inv.onHand !== null && inv.onHand < 0) {
      issues.push({ rowRef, reason: "onHand no puede ser negativo" });
    }
    if (inv.withdrawn < 0) {
      issues.push({ rowRef, reason: "withdrawn no puede ser negativo" });
    }
  });

  snapshot.actors.forEach((actor, index) => {
    if (!CANONICAL_ROLES.includes(actor.role)) {
      issues.push({
        rowRef: `actors[${index}](${actor.actorId})`,
        reason: `Rol no canónico: ${actor.role}`,
      });
    }
  });

  return issues;
}

async function validateReceiptNotices(
  snapshot: WorksiteSnapshot,
  tx: Prisma.TransactionClient,
): Promise<ValidationIssue[]> {
  const linkedReceipts = snapshot.receipts.flatMap((receipt, index) =>
    receipt.noticeId === null ? [] : [{ receipt, index, noticeId: receipt.noticeId }],
  );
  if (linkedReceipts.length === 0) return [];

  const notices = await tx.internalNotice.findMany({
    where: {
      workId: snapshot.workId,
      kind: "aviso_recepcion_confirmado",
      recipientRole: "warehouse",
      noticeId: { in: linkedReceipts.map(({ noticeId }) => noticeId) },
    },
    select: { noticeId: true, workItemId: true, materialId: true },
  });
  const noticeById = new Map(notices.map((notice) => [notice.noticeId, notice]));
  const issues: ValidationIssue[] = [];

  for (const { receipt, index, noticeId } of linkedReceipts) {
    const rowRef = `receipts[${index}](${receipt.deliveryId})`;
    const notice = noticeById.get(noticeId);
    if (!notice) {
      issues.push({ rowRef, reason: `No existe un aviso confirmado a bodega en esta obra para ${noticeId}` });
    } else if (notice.materialId !== receipt.materialId || !snapshot.requirements.some((requirement) =>
      requirement.workItemId === notice.workItemId &&
      requirement.materialId === receipt.materialId &&
      requirement.unit === receipt.unit &&
      requirement.suppliedBy === "subcontratista",
    )) {
      issues.push({ rowRef, reason: "El aviso no corresponde a la partida, material, unidad o suministrador de la recepción" });
    }
  }

  return issues;
}

async function writeWorksiteOperationalData(
  tx: Prisma.TransactionClient,
  snapshot: WorksiteSnapshot,
  saveBaseline: boolean,
  auditAction: "cargar_obra" | "reiniciar_obra",
  actor: ActorContext,
  auditReason: string | null,
) {
  const { workId } = snapshot;

  await tx.work.upsert({
    where: { workId },
    create: {
      workId,
      workName: snapshot.workName,
      timezone: snapshot.timezone,
      simulatedNow: snapshot.simulatedNow,
      planVersion: snapshot.planVersion,
      revision: snapshot.revision,
      source: snapshot.evidence.source,
      sourceRecordId: snapshot.evidence.sourceRecordId,
      observedAt: snapshot.evidence.observedAt,
      receivedAt: snapshot.evidence.receivedAt,
      reportedBy: snapshot.evidence.reportedBy,
      verificationStatus: snapshot.evidence.verificationStatus,
      validUntil: snapshot.evidence.validUntil ?? null,
      agentPaused: snapshot.control.agentPaused,
      anticipationDays: snapshot.control.anticipationDays,
      receiptNoticeDays: snapshot.control.receiptNoticeDays,
      dailyReportDeadline: snapshot.control.dailyReportDeadline,
      shiftBlocksJson: JSON.stringify(snapshot.control.shiftBlocks),
      dateOnlyReceiptRule: snapshot.control.dateOnlyReceiptRule,
    },
    update: {
      workName: snapshot.workName,
      timezone: snapshot.timezone,
      simulatedNow: snapshot.simulatedNow,
      planVersion: snapshot.planVersion,
      revision: snapshot.revision,
      source: snapshot.evidence.source,
      sourceRecordId: snapshot.evidence.sourceRecordId,
      observedAt: snapshot.evidence.observedAt,
      receivedAt: snapshot.evidence.receivedAt,
      reportedBy: snapshot.evidence.reportedBy,
      verificationStatus: snapshot.evidence.verificationStatus,
      validUntil: snapshot.evidence.validUntil ?? null,
      agentPaused: snapshot.control.agentPaused,
      anticipationDays: snapshot.control.anticipationDays,
      receiptNoticeDays: snapshot.control.receiptNoticeDays,
      dailyReportDeadline: snapshot.control.dailyReportDeadline,
      shiftBlocksJson: JSON.stringify(snapshot.control.shiftBlocks),
      dateOnlyReceiptRule: snapshot.control.dateOnlyReceiptRule,
    },
  });

  // Limpia SOLO datos operativos de la obra; NUNCA toca DemoAccount ni DemoSession.
  await tx.auditEventRecord.deleteMany({ where: { workId } });
  const receiptNoticeIds = snapshot.receipts.flatMap(({ noticeId }) => noticeId === null ? [] : [noticeId]);
  await tx.internalNotice.deleteMany({
    where: { workId, noticeId: { notIn: receiptNoticeIds } },
  });
  await tx.decisionEventRecord.deleteMany({ where: { workId } });
  await tx.alternativeProposalRecord.deleteMany({ where: { workId } });
  await tx.alternativeCaseRecord.deleteMany({ where: { workId } });
  await tx.deliveryCommitmentRecord.deleteMany({ where: { workId } });
  await tx.dailyProgressReport.deleteMany({ where: { workId } });
  await tx.inventoryRecord.deleteMany({ where: { workId } });
  await tx.receipt.deleteMany({ where: { workId } });
  await tx.purchaseOrderLine.deleteMany({ where: { workId } });
  await tx.workAssignment.deleteMany({ where: { workId } });
  await tx.materialRequirement.deleteMany({ where: { workId } });
  await tx.crew.deleteMany({ where: { workId } });
  await tx.workFront.deleteMany({ where: { workId } });
  await tx.workItem.deleteMany({ where: { workId } });
  await tx.workActor.deleteMany({ where: { workId } });

  if (snapshot.actors.length > 0) {
    await tx.workActor.createMany({
      data: snapshot.actors.map((actorEntry) => ({
        workId,
        actorId: actorEntry.actorId,
        role: actorEntry.role,
        roleLabel: actorEntry.roleLabel,
        personaName: actorEntry.personaName,
        organization: actorEntry.organization,
      })),
    });
  }

  if (snapshot.workItems.length > 0) {
    await tx.workItem.createMany({
      data: snapshot.workItems.map((item) => ({
        workId,
        workItemId: item.workItemId,
        stageId: item.stageId,
        name: item.name,
        totalQuantity: item.totalQuantity,
        unit: item.unit,
      })),
    });
  }

  if (snapshot.fronts.length > 0) {
    await tx.workFront.createMany({
      data: snapshot.fronts.map((front) => ({
        workId,
        frontId: front.frontId,
        name: front.name,
        floor: front.floor,
        released: front.released,
        releaseNote: front.releaseNote ?? null,
      })),
    });
  }

  if (snapshot.crews.length > 0) {
    await tx.crew.createMany({
      data: snapshot.crews.map((crew) => ({
        workId,
        crewId: crew.crewId,
        name: crew.name,
        organization: crew.organization,
        ownerActorId: crew.ownerActorId,
        headcount: crew.headcount,
        specialtiesJson: JSON.stringify(crew.specialties),
        available: crew.available,
      })),
    });
  }

  if (snapshot.requirements.length > 0) {
    await tx.materialRequirement.createMany({
      data: snapshot.requirements.map((req) => ({
        workId,
        requirementId: req.requirementId,
        workItemId: req.workItemId,
        materialId: req.materialId,
        materialName: req.materialName,
        technicalDescription: req.technicalDescription,
        unit: req.unit,
        consumptionPerUnit: req.consumptionPerUnit,
        suppliedBy: req.suppliedBy,
      })),
    });
  }

  const allAssignments = [
    ...snapshot.plan.map((item) => ({ item, isCandidate: false })),
    ...snapshot.candidateActivities.map((item) => ({
      item,
      isCandidate: true,
    })),
  ];

  if (allAssignments.length > 0) {
    await tx.workAssignment.createMany({
      data: allAssignments.map(({ item, isCandidate }) => ({
        workId,
        assignmentId: item.assignmentId,
        activityId: item.activityId,
        frontId: item.frontId,
        workItemId: item.workItemId,
        requirementId: item.requirementId,
        specialty: item.specialty,
        aliasId: item.aliasId ?? null,
        crewId: item.crewId,
        date: item.date,
        startTime: item.startTime,
        endTime: item.endTime,
        plannedQuantity: item.plannedQuantity,
        predecessorsJson: JSON.stringify(item.predecessors),
        released: item.released,
        skilled: item.skilled,
        available: item.available,
        restrictionsJson: JSON.stringify(item.restrictions),
        isCandidate,
        planVersion: snapshot.planVersion,
      })),
    });
  }

  if (snapshot.purchaseOrderLines.length > 0) {
    const supplierNames = new Map(snapshot.actors
      .filter((actor) => actor.role === "supplier")
      .map((actor) => [actor.actorId, actor.organization]));
    const supplierIds = [
      ...new Set(
        snapshot.purchaseOrderLines
          .map((line) => line.supplierId)
          .filter((supplierId): supplierId is string => supplierId !== null),
      ),
    ];
    if (supplierIds.length > 0) {
      const existingSuppliers = await tx.supplier.findMany({
        where: { supplierId: { in: supplierIds } },
        select: { supplierId: true },
      });
      const existingSupplierIds = new Set(
        existingSuppliers.map(({ supplierId }) => supplierId),
      );
      const newSupplierIds = supplierIds.filter(
        (supplierId) => !existingSupplierIds.has(supplierId),
      );
      await tx.supplier.createMany({
        data: newSupplierIds.map((supplierId) => ({
          supplierId,
          supplierName: supplierNames.get(supplierId) ?? supplierId,
        })),
      });
    }

    await tx.purchaseOrderLine.createMany({
      data: snapshot.purchaseOrderLines.map((line, index) => ({
        workId,
        lineKey: line.lineId ?? `SIN_OC:${line.materialId}:${index}`,
        orderId: line.orderId,
        issuedAt: line.issuedAt,
        orderStatus: line.orderStatus,
        lineId: line.lineId,
        materialId: line.materialId,
        unit: line.unit,
        supplierId: line.supplierId,
        executorId: line.executorId,
        deadlineOwnerId: line.deadlineOwnerId,
        ordered: line.ordered,
        received: line.received,
        allocationsJson: JSON.stringify(line.allocations),
      })),
    });
  }

  if (snapshot.receipts.length > 0) {
    await tx.receipt.createMany({
      data: snapshot.receipts.map((receipt) => ({
        workId,
        deliveryId: receipt.deliveryId,
        materialId: receipt.materialId,
        unit: receipt.unit,
        quantity: receipt.quantity,
        date: receipt.date,
        time: receipt.time,
        lineId: receipt.lineId,
        noticeId: receipt.noticeId,
      })),
    });
  }

  if (snapshot.inventory.length > 0) {
    await tx.inventoryRecord.createMany({
      data: snapshot.inventory.map((inv) => ({
        workId,
        materialId: inv.materialId,
        unit: inv.unit,
        onHand: inv.onHand,
        withdrawn: inv.withdrawn,
        reservedJson: JSON.stringify(inv.reserved),
      })),
    });
  }

  if (saveBaseline) {
    const snapshotJson = JSON.stringify(snapshot);
    const preserveBaseline = workId === CASO_CERO_WORK_ID && auditAction === "cargar_obra";
    await tx.worksiteBaseline.upsert({
      where: { workId },
      create: { workId, snapshotJson },
      update: preserveBaseline ? {} : { snapshotJson, savedAt: new Date() },
    });
  }

  const primaryWorkItemId = snapshot.workItems[0]?.workItemId ?? "P-TAB";
  await tx.auditEventRecord.create({
    data: {
      eventId: `EVT-${auditAction.toUpperCase()}-${workId}-R${snapshot.revision}-${Date.now()}`,
      workId,
      workItemId: primaryWorkItemId,
      proposalId: null,
      revision: snapshot.revision,
      category: auditAction === "cargar_obra" ? "carga" : "control",
      actorId: actor.actorId,
      role: actor.role,
      action: auditAction,
      summary:
        auditAction === "cargar_obra"
          ? `Obra cargada con el plan versión ${snapshot.planVersion}.`
          : `Obra reiniciada al punto de partida, con el plan versión ${snapshot.planVersion}.`,
      reason: auditReason,
      occurredAt: snapshot.simulatedNow,
      evidenceJson: JSON.stringify(snapshot.evidence),
      resultingPlanVersion: snapshot.planVersion,
    },
  });
}

/**
 * Carga y valida una revisión de obra en SQLite (Plan 1.3 · worksite-inputs).
 * Si falla alguna validación (ej. cruce a otra obra HU-1), conserva intacta la versión previa.
 */
export async function loadWorksite(
  snapshot: WorksiteSnapshot,
  actor: ActorContext,
  db: PrismaClient = prisma,
): Promise<LoadWorksiteResult> {
  if (actor.role !== "admin") {
    return {
      ok: false,
      status: 403,
      error: "Solo el administrador de obra puede cargar una versión de obra.",
    };
  }
  if (actor.workId && actor.workId !== snapshot.workId) {
    return {
      ok: false,
      status: 403,
      error: "El actor autenticado no pertenece a la obra solicitada.",
    };
  }

  const issues = await db.$transaction(async (tx) => {
    const snapshotIssues = validateWorksiteSnapshot(snapshot);
    if (snapshotIssues.length > 0) return snapshotIssues;

    const noticeIssues = await validateReceiptNotices(snapshot, tx);
    if (noticeIssues.length > 0) return noticeIssues;

    await writeWorksiteOperationalData(
      tx,
      snapshot,
      snapshot.planVersion === 1,
      "cargar_obra",
      actor,
      null,
    );
    await seedDemoAccounts(tx);
    return [];
  });
  if (issues.length > 0) {
    return {
      ok: false,
      status: 422,
      error: "Revisión rechazada por inconsistencias; se conserva la versión anterior.",
      errors: issues,
    };
  }

  return {
    ok: true,
    status: 200,
    actorId: actor.actorId,
    workId: snapshot.workId,
    planVersion: snapshot.planVersion,
    revision: snapshot.revision,
    source: snapshot.evidence.source,
    observedAt: snapshot.evidence.observedAt,
  };
}

/**
 * Reconstruye el WorksiteSnapshot v1.1 vigente desde SQLite.
 */
export async function getCurrentWorksite(
  workId = CASO_CERO_WORK_ID,
  db: PrismaClient = prisma,
): Promise<WorksiteSnapshot | null> {
  const work = await db.work.findUnique({
    where: { workId },
    include: {
      actors: { orderBy: { actorId: "asc" } },
      workItems: { orderBy: { workItemId: "asc" } },
      fronts: { orderBy: { frontId: "asc" } },
      crews: { orderBy: { crewId: "asc" } },
      requirements: { orderBy: { requirementId: "asc" } },
      assignments: { orderBy: [{ date: "asc" }, { startTime: "asc" }, { assignmentId: "asc" }] },
      purchaseOrderLines: { include: { supplier: true }, orderBy: { lineKey: "asc" } },
      receipts: { orderBy: { deliveryId: "asc" } },
      inventory: { orderBy: { materialId: "asc" } },
    },
  });

  if (!work) return null;

  const actors: ActorDirectoryEntry[] = work.actors.map((row) => ({
    actorId: row.actorId,
    role: row.role as CanonicalRole,
    roleLabel: row.roleLabel,
    personaName: row.personaName,
    organization: row.organization,
  }));

  const workItems: WorkItem[] = work.workItems.map((row) => ({
    workId: row.workId,
    stageId: row.stageId,
    workItemId: row.workItemId,
    name: row.name,
    totalQuantity: row.totalQuantity,
    unit: row.unit,
  }));

  const fronts: WorkFront[] = work.fronts.map((row) => ({
    workId: row.workId,
    frontId: row.frontId,
    name: row.name,
    floor: row.floor,
    released: row.released,
    ...(row.releaseNote ? { releaseNote: row.releaseNote } : {}),
  }));

  const crews: Crew[] = work.crews.map((row) => ({
    workId: row.workId,
    crewId: row.crewId,
    name: row.name,
    organization: row.organization,
    ownerActorId: row.ownerActorId,
    headcount: row.headcount,
    specialties: JSON.parse(row.specialtiesJson) as string[],
    available: row.available,
  }));

  const requirements: MaterialRequirement[] = work.requirements.map((row) => ({
    workId: row.workId,
    requirementId: row.requirementId,
    workItemId: row.workItemId,
    materialId: row.materialId,
    materialName: row.materialName,
    technicalDescription: row.technicalDescription,
    unit: row.unit,
    consumptionPerUnit: row.consumptionPerUnit,
    suppliedBy: row.suppliedBy as SuppliedBy,
  }));

  const toAssignment = (
    row: (typeof work.assignments)[number],
  ): WorkAssignment => ({
    workId: row.workId,
    activityId: row.activityId,
    frontId: row.frontId,
    workItemId: row.workItemId,
    requirementId: row.requirementId,
    specialty: row.specialty,
    assignmentId: row.assignmentId,
    ...(row.aliasId ? { aliasId: row.aliasId } : {}),
    crewId: row.crewId,
    date: row.date,
    startTime: row.startTime,
    endTime: row.endTime,
    plannedQuantity: row.plannedQuantity,
    predecessors: JSON.parse(row.predecessorsJson) as string[],
    released: row.released,
    skilled: row.skilled,
    available: row.available,
    restrictions: JSON.parse(row.restrictionsJson) as string[],
  });

  const plan = work.assignments
    .filter((row) => !row.isCandidate)
    .map(toAssignment);
  const candidateActivities = work.assignments
    .filter((row) => row.isCandidate)
    .map(toAssignment);

  const purchaseOrderLines: PurchaseOrderLine[] = work.purchaseOrderLines.map(
    (row) => ({
      workId: row.workId,
      orderId: row.orderId,
      issuedAt: row.issuedAt,
      orderStatus: row.orderStatus as OrderStatus,
      lineId: row.lineId,
      materialId: row.materialId,
      unit: row.unit,
      supplierId: row.supplierId,
      supplierName: row.supplier?.supplierName ?? null,
      executorId: row.executorId,
      deadlineOwnerId: row.deadlineOwnerId,
      ordered: row.ordered,
      received: row.received,
      allocations: JSON.parse(row.allocationsJson) as OrderAllocation[],
    }),
  );

  const receipts: Receipt[] = work.receipts.map((row) => ({
    workId: row.workId,
    deliveryId: row.deliveryId,
    materialId: row.materialId,
    unit: row.unit,
    quantity: row.quantity,
    date: row.date,
    time: row.time,
    lineId: row.lineId,
    noticeId: row.noticeId,
  }));

  const inventory: InventoryRecord[] = work.inventory.map((row) => ({
    workId: row.workId,
    materialId: row.materialId,
    unit: row.unit,
    onHand: row.onHand,
    withdrawn: row.withdrawn,
    reserved: JSON.parse(row.reservedJson) as StockReservation[],
  }));

  return {
    contractVersion: CONTRACT_VERSION,
    workId: work.workId,
    workName: work.workName,
    timezone: "America/Santiago",
    simulatedNow: work.simulatedNow,
    planVersion: work.planVersion,
    revision: work.revision,
    evidence: {
      workId: work.workId,
      revision: work.revision,
      source: work.source,
      sourceRecordId: work.sourceRecordId,
      observedAt: work.observedAt,
      receivedAt: work.receivedAt,
      reportedBy: work.reportedBy,
      verificationStatus: work.verificationStatus as VerificationStatus,
      validUntil: work.validUntil,
    },
    control: {
      workId: work.workId,
      agentPaused: work.agentPaused,
      anticipationDays: work.anticipationDays,
      receiptNoticeDays: work.receiptNoticeDays,
      dailyReportDeadline: work.dailyReportDeadline,
      shiftBlocks: JSON.parse(work.shiftBlocksJson) as ShiftBlockConfig[],
      dateOnlyReceiptRule: "next_workday",
    },
    actors,
    workItems,
    fronts,
    crews,
    requirements,
    plan,
    candidateActivities,
    purchaseOrderLines,
    receipts,
    inventory,
  };
}

/**
 * Restablece la obra sintética a su versión 1 inicial (2026-12-20 08:00).
 * Restringido al rol `admin`. Preserva cuentas y sesiones de `add-demo-role-login`.
 */
export async function resetWorksite(
  request: ResetWorksiteRequest,
  db: PrismaClient = prisma,
): Promise<ResetWorksiteResult> {
  if (request.role !== "admin") {
    return {
      ok: false,
      status: 403,
      error:
        "Solo el administrador de obra puede reiniciar la obra sintética.",
    };
  }

  let baselineSnapshot: WorksiteSnapshot;
  if (request.workId === CASO_CERO_WORK_ID) {
    // Recupera los datos originales aunque una versión anterior haya reemplazado la línea base guardada.
    baselineSnapshot = loadCasoCeroFromCsvDir();
  } else {
    const existingBaseline = await db.worksiteBaseline.findUnique({
      where: { workId: request.workId },
    });
    if (!existingBaseline) {
      return {
        ok: false,
        status: 404,
        error: `No existe una línea base registrada para la obra ${request.workId}.`,
      };
    }
    baselineSnapshot = JSON.parse(existingBaseline.snapshotJson) as WorksiteSnapshot;
  }

  const normalizedBaseline: WorksiteSnapshot = {
    ...baselineSnapshot,
    planVersion: 1,
    revision: 1,
    simulatedNow: baselineSnapshot.simulatedNow || CASO_CERO_SIMULATED_NOW,
    control: {
      ...baselineSnapshot.control,
      agentPaused: false,
    },
  };

  const restoredAt = new Date().toISOString();

  await db.$transaction(async (tx) => {
    // Una recepción asociada pertenece al caso sintético y se elimina con su auditoría al reiniciarlo.
    await tx.providerMessageRecord.deleteMany({ where: { workId: request.workId } });
    await writeWorksiteOperationalData(
      tx,
      normalizedBaseline,
      true,
      "reiniciar_obra",
      {
        actorId: request.actorId,
        role: request.role,
        workId: request.workId,
      },
      request.reason,
    );
    // Garantiza las cuentas por actor sin tocar contraseñas ni sesiones activas.
    await seedDemoAccounts(tx);
  });

  return {
    ok: true,
    status: 200,
    actorId: request.actorId,
    workId: normalizedBaseline.workId,
    planVersion: normalizedBaseline.planVersion,
    revision: normalizedBaseline.revision,
    simulatedNow: normalizedBaseline.simulatedNow,
    restoredAt,
  };
}
