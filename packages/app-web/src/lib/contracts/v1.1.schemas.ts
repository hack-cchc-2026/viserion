import { z } from "zod";
import type {
  AlternativeProposal,
  AuditLogResponse,
  DailyPreventiveAnalysisRequest,
  DailyPreventiveAnalysisResponse,
  DailyPreventiveAnalysisWorkResult,
  DecisionRecord,
  DecisionSequence,
  DeliveryCommitment,
  ReadinessEvaluation,
  ResetWorksiteRequest,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const localTimeRegex = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const isoDateTimeWithOffsetRegex =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export const isoDateSchema = z
  .string()
  .regex(isoDateRegex, "Debe usar fecha ISO YYYY-MM-DD");

export const localTimeSchema = z
  .string()
  .regex(localTimeRegex, "Debe usar hora local HH:mm en America/Santiago");

export const isoDateTimeSchema = z
  .string()
  .regex(
    isoDateTimeWithOffsetRegex,
    "Debe usar instante ISO 8601 con zona horaria",
  );

export const canonicalRoleSchema = z.enum([
  "admin",
  "site_manager",
  "warehouse",
  "procurement",
  "supplier",
  "subcontractor",
]);

export const suppliedBySchema = z.enum(["constructora", "subcontratista"]);
export const orderStatusSchema = z.enum(["sin_oc", "emitida", "aprobada"]);
export const verificationStatusSchema = z.enum([
  "verificado",
  "pendiente",
  "conflicto",
]);
export const readinessStatusSchema = z.enum([
  "verde",
  "amarillo",
  "rojo",
  "por_verificar",
]);
export const commitmentStatusSchema = z.enum(["confirmado", "por_aclarar"]);
export const proposalStatusSchema = z.enum([
  "propuesta",
  "invalidada",
  "espera_conformidad",
  "aplicada",
  "rechazada",
]);
export const decisionActionSchema = z.enum([
  "corregir",
  "rechazar",
  "aprobar",
  "confirmar_cuadrilla",
  "declinar_cuadrilla",
  "pausar_agente",
  "reanudar_agente",
  "reiniciar_obra",
]);

export const dailyPreventiveAnalysisRequestSchema = z.strictObject({}) satisfies z.ZodType<DailyPreventiveAnalysisRequest>;

export const dailyPreventiveAnalysisWorkResultSchema = z.strictObject({
  workId: z.string().min(1),
  status: z.enum(["completed", "paused", "failed"]),
  ptabDispatch: z.enum(["completed", "not_applicable", "paused", "failed"]),
}) satisfies z.ZodType<DailyPreventiveAnalysisWorkResult>;

export const dailyPreventiveAnalysisResponseSchema = z.strictObject({
  results: z.array(dailyPreventiveAnalysisWorkResultSchema),
}) satisfies z.ZodType<DailyPreventiveAnalysisResponse>;

export const evidenceSchema = z.object({
  workId: z.string().min(1),
  revision: z.number().int().positive(),
  source: z.string().min(1),
  sourceRecordId: z.string().min(1),
  observedAt: isoDateTimeSchema,
  receivedAt: isoDateTimeSchema,
  reportedBy: z.string().min(1),
  verificationStatus: verificationStatusSchema,
  validUntil: isoDateTimeSchema.nullable().optional(),
});

export const actorDirectoryEntrySchema = z.object({
  actorId: z.string().min(1),
  role: canonicalRoleSchema,
  roleLabel: z.string().min(1),
  personaName: z.string().min(1),
  organization: z.string().min(1),
});

export const workItemSchema = z.object({
  workId: z.string().min(1),
  stageId: z.string().min(1),
  workItemId: z.string().min(1),
  name: z.string().min(1),
  totalQuantity: z.number().positive(),
  unit: z.string().min(1),
});

export const workFrontSchema = z.object({
  workId: z.string().min(1),
  frontId: z.string().min(1),
  name: z.string().min(1),
  floor: z.number().int(),
  released: z.boolean().nullable(),
  releaseNote: z.string().optional(),
});

export const crewSchema = z.object({
  workId: z.string().min(1),
  crewId: z.string().min(1),
  name: z.string().min(1),
  organization: z.string().min(1),
  ownerActorId: z.string().min(1),
  headcount: z.number().int().positive(),
  specialties: z.array(z.string().min(1)).min(1),
  available: z.boolean(),
});

export const materialRequirementSchema = z.object({
  workId: z.string().min(1),
  requirementId: z.string().min(1),
  workItemId: z.string().min(1),
  materialId: z.string().min(1),
  materialName: z.string().min(1),
  technicalDescription: z.string().max(240).nullable().default(null),
  unit: z.string().min(1),
  consumptionPerUnit: z.number().positive(),
  suppliedBy: suppliedBySchema,
});

export const workAssignmentSchema = z
  .object({
    workId: z.string().min(1),
    activityId: z.string().min(1),
    frontId: z.string().min(1),
    workItemId: z.string().min(1),
    requirementId: z.string().min(1),
    specialty: z.string().min(1),
    assignmentId: z.string().min(1),
    aliasId: z.string().min(1).optional(),
    crewId: z.string().min(1),
    date: isoDateSchema,
    startTime: localTimeSchema,
    endTime: localTimeSchema,
    plannedQuantity: z.number().nonnegative(),
    predecessors: z.array(z.string()),
    released: z.boolean().nullable(),
    skilled: z.boolean(),
    available: z.boolean(),
    restrictions: z.array(z.string()),
  })
  .refine((value) => value.startTime < value.endTime, {
    message: "startTime debe ser anterior a endTime",
    path: ["endTime"],
  });

export const purchaseOrderLineSchema = z
  .object({
    workId: z.string().min(1),
    orderId: z.string().min(1).nullable(),
    issuedAt: isoDateSchema.nullable(),
    orderStatus: orderStatusSchema,
    lineId: z.string().min(1).nullable(),
    materialId: z.string().min(1),
    unit: z.string().min(1),
    supplierId: z.string().min(1).nullable(),
    supplierName: z.string().min(1).nullable().optional(),
    executorId: z.string().min(1),
    deadlineOwnerId: z.string().min(1),
    ordered: z.number().nonnegative(),
    received: z.number().nonnegative(),
    allocations: z.array(
      z.object({
        requirementId: z.string().min(1),
        quantity: z.number().nonnegative(),
      }),
    ),
  })
  .superRefine((line, ctx) => {
    if (line.orderStatus === "sin_oc" && line.lineId !== null) {
      ctx.addIssue({
        code: "custom",
        message: "Sin OC no se debe inventar lineId",
        path: ["lineId"],
      });
    }
    const allocatedTotal = line.allocations.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );
    if (allocatedTotal > line.ordered) {
      ctx.addIssue({
        code: "custom",
        message: "La distribución entre requerimientos no puede exceder ordered",
        path: ["allocations"],
      });
    }
  });

export const receiptSchema = z
  .object({
    workId: z.string().min(1),
    deliveryId: z.string().min(1),
    materialId: z.string().min(1),
    unit: z.string().min(1),
    quantity: z.number().positive(),
    date: isoDateSchema,
    time: localTimeSchema.nullable(),
    lineId: z.string().min(1).nullable(),
    noticeId: z.string().min(1).nullable(),
  })
  .refine(
    (receipt) => (receipt.lineId !== null) !== (receipt.noticeId !== null),
    {
      message:
        "Cada recepción exige exactamente un origen: lineId o noticeId (XOR)",
      path: ["lineId"],
    },
  );

export const inventoryRecordSchema = z.object({
  workId: z.string().min(1),
  materialId: z.string().min(1),
  unit: z.string().min(1),
  onHand: z.number().nonnegative().nullable(),
  withdrawn: z.number().nonnegative(),
  reserved: z.array(
    z.object({
      assignmentId: z.string().min(1),
      quantity: z.number().nonnegative(),
    }),
  ),
});

export const worksiteControlSchema = z.object({
  workId: z.string().min(1),
  agentPaused: z.boolean(),
  anticipationDays: z.number().int().positive(),
  receiptNoticeDays: z.number().int().nonnegative(),
  dailyReportDeadline: localTimeSchema,
  shiftBlocks: z
    .array(
      z
        .object({
          id: z.string().min(1),
          startTime: localTimeSchema,
          endTime: localTimeSchema,
        })
        .refine((block) => block.startTime < block.endTime, {
          message: "El bloque debe iniciar antes de terminar",
          path: ["endTime"],
        }),
    )
    .min(1),
  dateOnlyReceiptRule: z.literal("next_workday"),
});

export const worksiteSnapshotSchema = z
  .object({
    contractVersion: z.literal("1.1"),
    workId: z.string().min(1),
    workName: z.string().min(1),
    timezone: z.literal("America/Santiago"),
    simulatedNow: isoDateTimeSchema,
    planVersion: z.number().int().positive(),
    revision: z.number().int().positive(),
    evidence: evidenceSchema,
    control: worksiteControlSchema,
    actors: z.array(actorDirectoryEntrySchema).min(1),
    workItems: z.array(workItemSchema).min(1),
    fronts: z.array(workFrontSchema).min(1),
    crews: z.array(crewSchema).min(1),
    requirements: z.array(materialRequirementSchema).min(1),
    plan: z.array(workAssignmentSchema).min(1),
    candidateActivities: z.array(workAssignmentSchema),
    purchaseOrderLines: z.array(purchaseOrderLineSchema),
    receipts: z.array(receiptSchema),
    inventory: z.array(inventoryRecordSchema),
  })
  .superRefine((snapshot, ctx) => {
    const { workId } = snapshot;

    const assertSameWork = (
      records: Array<{ workId: string }>,
      field: string,
    ) => {
      records.forEach((record, index) => {
        if (record.workId !== workId) {
          ctx.addIssue({
            code: "custom",
            message: `Referencia cruzada a otra obra (${record.workId} != ${workId})`,
            path: [field, index, "workId"],
          });
        }
      });
    };

    if (snapshot.evidence.workId !== workId) {
      ctx.addIssue({
        code: "custom",
        message: "La evidencia pertenece a otra obra",
        path: ["evidence", "workId"],
      });
    }
    if (snapshot.control.workId !== workId) {
      ctx.addIssue({
        code: "custom",
        message: "El control pertenece a otra obra",
        path: ["control", "workId"],
      });
    }

    assertSameWork(snapshot.workItems, "workItems");
    assertSameWork(snapshot.fronts, "fronts");
    assertSameWork(snapshot.crews, "crews");
    assertSameWork(snapshot.requirements, "requirements");
    assertSameWork(snapshot.plan, "plan");
    assertSameWork(snapshot.candidateActivities, "candidateActivities");
    assertSameWork(snapshot.purchaseOrderLines, "purchaseOrderLines");
    assertSameWork(snapshot.receipts, "receipts");
    assertSameWork(snapshot.inventory, "inventory");

    const requirementIds = new Set(
      snapshot.requirements.map((req) => req.requirementId),
    );
    const frontIds = new Set(snapshot.fronts.map((front) => front.frontId));
    const crewIds = new Set(snapshot.crews.map((crew) => crew.crewId));
    const workItemIds = new Set(
      snapshot.workItems.map((item) => item.workItemId),
    );

    const validateAssignments = (
      assignments: WorksiteSnapshot["plan"],
      field: string,
    ) => {
      assignments.forEach((assignment, index) => {
        if (!workItemIds.has(assignment.workItemId)) {
          ctx.addIssue({
            code: "custom",
            message: `workItemId inexistente: ${assignment.workItemId}`,
            path: [field, index, "workItemId"],
          });
        }
        if (!requirementIds.has(assignment.requirementId)) {
          ctx.addIssue({
            code: "custom",
            message: `requirementId inexistente: ${assignment.requirementId}`,
            path: [field, index, "requirementId"],
          });
        }
        if (!frontIds.has(assignment.frontId)) {
          ctx.addIssue({
            code: "custom",
            message: `frontId inexistente: ${assignment.frontId}`,
            path: [field, index, "frontId"],
          });
        }
        if (!crewIds.has(assignment.crewId)) {
          ctx.addIssue({
            code: "custom",
            message: `crewId inexistente: ${assignment.crewId}`,
            path: [field, index, "crewId"],
          });
        }
      });
    };

    validateAssignments(snapshot.plan, "plan");
    validateAssignments(snapshot.candidateActivities, "candidateActivities");

    const lineById = new Map(
      snapshot.purchaseOrderLines
        .filter((line) => line.lineId !== null)
        .map((line) => [line.lineId as string, line]),
    );

    snapshot.receipts.forEach((receipt, index) => {
      if (receipt.lineId !== null) {
        const line = lineById.get(receipt.lineId);
        if (!line) {
          ctx.addIssue({
            code: "custom",
            message: `lineId de recepción no existe en la obra: ${receipt.lineId}`,
            path: ["receipts", index, "lineId"],
          });
        } else if (line.materialId !== receipt.materialId) {
          ctx.addIssue({
            code: "custom",
            message: `Material de recepción (${receipt.materialId}) no coincide con la línea OC (${line.materialId})`,
            path: ["receipts", index, "materialId"],
          });
        }
      }
    });
  }) satisfies z.ZodType<WorksiteSnapshot>;

export const deliveryCommitmentSchema = z.object({
  contractVersion: z.literal("1.1"),
  eventId: z.string().min(1),
  workId: z.string().min(1),
  revision: z.number().int().positive(),
  lineId: z.string().min(1),
  materialId: z.string().min(1),
  supplierId: z.string().min(1),
  original: z.string().min(1),
  tranches: z.array(
    z.object({
      quantity: z.number().positive(),
      unit: z.string().min(1),
      date: isoDateSchema,
      time: localTimeSchema.nullable(),
    }),
  ),
  status: commitmentStatusSchema,
  clarificationReason: z.string().nullable().optional(),
  evidence: evidenceSchema,
}) satisfies z.ZodType<DeliveryCommitment>;

export const readinessEvaluationSchema = z.object({
  contractVersion: z.literal("1.1"),
  workId: z.string().min(1),
  workItemId: z.string().min(1),
  revision: z.number().int().positive(),
  evaluatedAt: isoDateTimeSchema,
  readiness: readinessStatusSchema,
  progress: z.number().min(0).max(100).nullable(),
  deviation: z.number().nullable(),
  physicalStockOnHand: z.number().nonnegative().nullable(),
  totalShortageQuantity: z.number().nonnegative(),
  materials: z.array(z.object({
    requirementId: z.string().min(1),
    materialId: z.string().min(1),
    materialName: z.string().min(1),
    technicalDescription: z.string().max(240).nullable(),
    unit: z.string().min(1),
    suppliedBy: suppliedBySchema,
    readiness: readinessStatusSchema,
    totalShortageQuantity: z.number().nonnegative(),
    shortages: z.array(z.object({
      assignmentId: z.string().min(1),
      aliasId: z.string().min(1).optional(),
      activityId: z.string().min(1),
      frontId: z.string().min(1),
      crewId: z.string().min(1),
      date: isoDateSchema,
      startTime: localTimeSchema,
      endTime: localTimeSchema,
      requirementId: z.string().min(1),
      materialId: z.string().min(1),
      unit: z.string().min(1),
      requiredQuantity: z.number().nonnegative(),
      coveredByStock: z.number().nonnegative(),
      coveredByProjection: z.number().nonnegative(),
      shortageQuantity: z.number().nonnegative(),
    })),
    concurrentDemands: z.array(z.object({
      requirementId: z.string().min(1), materialId: z.string().min(1), unit: z.string().min(1),
      date: isoDateSchema, startTime: localTimeSchema, assignmentIds: z.array(z.string().min(1)).min(2),
      requiredQuantity: z.number().positive(), availableQuantity: z.number().nonnegative(),
      shortageQuantity: z.number().positive(), allocationStatus: z.literal("pendiente_terreno"),
    })),
    restrictions: z.array(z.object({
      restrictionId: z.string().min(1), type: z.enum(["faltante_por_bloque", "sin_oc", "sin_despacho_confirmado", "sin_aviso_recepcion", "dato_desconocido", "conflicto_evidencia"]),
      ownerRole: canonicalRoleSchema, ownerId: z.string().min(1).nullable(), status: z.enum(["abierta", "en_aclaracion", "cerrada"]), reason: z.string().min(1),
    })),
  })).default([]),
  shortages: z.array(
    z.object({
      assignmentId: z.string().min(1),
      aliasId: z.string().min(1).optional(),
      activityId: z.string().min(1),
      frontId: z.string().min(1),
      crewId: z.string().min(1),
      date: isoDateSchema,
      startTime: localTimeSchema,
      endTime: localTimeSchema,
      requirementId: z.string().min(1),
      materialId: z.string().min(1),
      unit: z.string().min(1),
      requiredQuantity: z.number().nonnegative(),
      coveredByStock: z.number().nonnegative(),
      coveredByProjection: z.number().nonnegative(),
      shortageQuantity: z.number().nonnegative(),
    }),
  ),
  concurrentDemands: z.array(z.object({
    requirementId: z.string().min(1),
    materialId: z.string().min(1),
    unit: z.string().min(1),
    date: isoDateSchema,
    startTime: localTimeSchema,
    assignmentIds: z.array(z.string().min(1)).min(2),
    requiredQuantity: z.number().positive(),
    availableQuantity: z.number().nonnegative(),
    shortageQuantity: z.number().positive(),
    allocationStatus: z.literal("pendiente_terreno"),
  })).optional(),
  restrictions: z.array(
    z.object({
      restrictionId: z.string().min(1),
      type: z.enum([
        "faltante_por_bloque",
        "sin_oc",
        "sin_despacho_confirmado",
        "sin_aviso_recepcion",
        "dato_desconocido",
        "conflicto_evidencia",
      ]),
      ownerRole: canonicalRoleSchema,
      ownerId: z.string().min(1).nullable(),
      status: z.enum(["abierta", "en_aclaracion", "cerrada"]),
      reason: z.string().min(1),
    }),
  ),
  evidence: evidenceSchema,
}) satisfies z.ZodType<ReadinessEvaluation>;

export const alternativeProposalSchema = z.object({
  contractVersion: z.literal("1.1"),
  proposalId: z.string().min(1),
  workId: z.string().min(1),
  revision: z.number().int().positive(),
  workItemId: z.string().min(1),
  optionId: z.string().min(1).nullable().optional(),
  moves: z.array(z.object({
    assignmentId: z.string().min(1),
    frontId: z.string().min(1),
    crewId: z.string().min(1),
    activityId: z.string().min(1),
    requirementId: z.string().min(1),
    materialId: z.string().min(1),
    unit: z.string().min(1),
    plannedQuantity: z.number().positive(),
  })).optional(),
  affectedAssignments: z.array(z.string().min(1)).min(1),
  recommendedFrontId: z.string().min(1).nullable(),
  alternatives: z.array(
    z.object({
      frontId: z.string().min(1),
      frontName: z.string().min(1),
      activityId: z.string().min(1),
      requirementId: z.string().min(1),
      materialId: z.string().min(1),
      specialty: z.string().min(1),
      plannedQuantityPerBlock: z.number().positive(),
      requiredMaterialTotal: z.number().positive(),
      availableStock: z.number().nonnegative().nullable(),
      eligible: z.boolean(),
      checks: z.object({
        sameSpecialty: z.boolean(),
        freeMaterial: z.boolean(),
        predecessorsReady: z.boolean(),
        frontReleased: z.boolean().nullable(),
        crewAvailable: z.boolean(),
      }),
      reasons: z.array(z.string().min(1)).min(1),
    }),
  ),
  status: proposalStatusSchema,
  reasons: z.array(z.string().min(1)),
  evidence: evidenceSchema,
}) satisfies z.ZodType<AlternativeProposal>;

export const decisionRecordSchema = z.object({
  contractVersion: z.literal("1.1"),
  eventId: z.string().min(1),
  workId: z.string().min(1),
  workItemId: z.string().min(1),
  proposalId: z.string().min(1).nullable(),
  revision: z.number().int().positive(),
  actorId: z.string().min(1),
  role: canonicalRoleSchema,
  action: decisionActionSchema,
  reason: z.string().min(1),
  occurredAt: isoDateTimeSchema,
  evidence: evidenceSchema,
  resultingPlanVersion: z.number().int().positive(),
}) satisfies z.ZodType<DecisionRecord>;

export const decisionSequenceSchema = z.object({
  contractVersion: z.literal("1.1"),
  workId: z.string().min(1),
  workItemId: z.string().min(1),
  decisions: z.array(decisionRecordSchema).min(1),
}) satisfies z.ZodType<DecisionSequence>;

export const auditLogResponseSchema = z.object({
  contractVersion: z.literal("1.1"),
  workId: z.string().min(1),
  workItemId: z.string().min(1),
  currentPlanVersion: z.number().int().positive(),
  agentPaused: z.boolean(),
  events: z
    .array(
      z.object({
        eventId: z.string().min(1),
        workId: z.string().min(1),
        workItemId: z.string().min(1),
        proposalId: z.string().min(1).nullable(),
        revision: z.number().int().positive(),
        category: z.enum([
          "carga",
          "consulta",
          "compromiso",
          "evaluacion",
          "propuesta",
          "decision",
          "plan",
          "control",
          "aviso",
        ]),
        actorId: z.string().min(1),
        role: z.union([canonicalRoleSchema, z.literal("agent")]),
        action: z.string().min(1),
        summary: z.string().min(1),
        reason: z.string().nullable(),
        occurredAt: isoDateTimeSchema,
        evidence: evidenceSchema,
        resultingPlanVersion: z.number().int().positive(),
      }),
    )
    .min(1),
}) satisfies z.ZodType<AuditLogResponse>;

/** Regla de control de rol para reinicio de obra sintética (worksite-inputs). */
export const resetWorksiteRequestSchema = z
  .object({
    workId: z.string().min(1),
    actorId: z.string().min(1),
    role: canonicalRoleSchema,
    reason: z.string().min(1),
  })
  .refine((request) => request.role === "admin", {
    message: "Solo el administrador de obra puede reiniciar la obra sintética",
    path: ["role"],
  }) satisfies z.ZodType<ResetWorksiteRequest>;
