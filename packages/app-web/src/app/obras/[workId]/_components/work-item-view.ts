import type { evaluateWorksite } from "@reagenda/agent";
import { shortDate } from "@/lib/format/dates";
import { quantityWithUnit } from "@/lib/format/text";

type Evaluation = Awaited<ReturnType<typeof evaluateWorksite>>[number];

export type WorkItemStatus = "covered" | "at_risk" | "shortage" | "unverified";

export type MaterialCardView = {
  requirementId: string;
  materialId: string;
  name: string;
  description: string;
  unit: string;
  status: WorkItemStatus;
  required: number;
  shortage: number | null;
  evidence: string[];
  purchaseOrders: {
    orderId: string;
    orderStatus: string;
    supplierName: string | null;
    ordered: number;
    received: number;
  }[];
  supplyOwner: string | null;
  receiptNotice: "sent" | "pending" | null;
};

export type WorkItemCardView = {
  workItemId: string;
  name: string;
  kind: "paint" | "partition" | "tile" | "trim" | "other";
  status: WorkItemStatus;
  shortage: string;
  secondary: { label: string; value: string; time: string | null } | null;
  summary: string;
  details: string[];
  materials: MaterialCardView[];
};

export type ProgressView = {
  dailyPlannedQuantity: number | null;
  plannedProgress: number | null;
  executedQuantity: number | null;
};

const STATUS_BY_READINESS: Record<string, WorkItemStatus> = {
  verde: "covered",
  amarillo: "at_risk",
  rojo: "shortage",
  por_verificar: "unverified",
};

const KIND_BY_KEYWORD: [RegExp, WorkItemCardView["kind"]][] = [
  [/pintura/i, "paint"],
  [/tabique/i, "partition"],
  [/cer[aá]mica|baldos/i, "tile"],
  [/moldura/i, "trim"],
];

const FALLBACK_SUMMARY: Record<WorkItemStatus, string> = {
  covered: "Material disponible para el plan",
  at_risk: "Cubierta solo con entregas por llegar",
  shortage: "Falta material para el plan",
  unverified: "Hay datos por verificar",
};

export function toWorkItemCard(
  evaluation: Evaluation,
  workItem: { name: string; unit: string } | undefined,
  progress: ProgressView | undefined,
  context: {
    purchaseOrderLines: {
      orderId: string | null;
      orderStatus: string;
      supplierId: string | null;
      ordered: number;
      received: number;
      allocations: { requirementId: string }[];
    }[];
    supplierNames: ReadonlyMap<string, string>;
    assignments: { requirementId: string; crewId: string; date: string; startTime: string; plannedQuantity: number }[];
    requirements: { requirementId: string; consumptionPerUnit: number }[];
    crews: { crewId: string; organization: string | null; ownerActorId: string | null }[];
    actorNames: ReadonlyMap<string, string>;
    receiptNotices: { materialId: string; workItemId: string; revision: number }[];
  },
): WorkItemCardView {
  const status = STATUS_BY_READINESS[evaluation.readiness] ?? "unverified";
  const unit = evaluation.shortages[0]?.unit ?? workItem?.unit ?? "unidad";
  const name = workItem?.name ?? evaluation.workItemId;
  const firstShortage = evaluation.shortages
    .filter((block) => block.shortageQuantity > 0)
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))[0];
  const secondary = firstShortage
    ? { label: "Fecha requerida", value: shortDate(firstShortage.date), time: firstShortage.startTime }
    : progress?.dailyPlannedQuantity
      ? { label: "Plan del día", value: quantityWithUnit(progress.dailyPlannedQuantity, unit), time: null }
      : null;
  const mainRestriction = evaluation.restrictions.find((restriction) => restriction.type !== "faltante_por_bloque");

  const details = [
    evaluation.progress === null
      ? "Avance: dato pendiente"
      : `Avance: ${evaluation.progress}% real${progress?.plannedProgress != null ? ` frente a ${progress.plannedProgress}% previsto` : ""}`,
    ...evaluation.restrictions
      .filter((restriction) => restriction.type !== "faltante_por_bloque")
      .map((restriction) => restriction.reason),
    ...evaluation.shortages
      .filter((block) => block.shortageQuantity > 0)
      .map((block) => `${block.aliasId ?? block.assignmentId}: faltan ${quantityWithUnit(block.shortageQuantity, block.unit)} el ${shortDate(block.date)} a las ${block.startTime}`),
    ...(evaluation.concurrentDemands ?? []).map(
      (demand) =>
        `Demanda simultánea: ${quantityWithUnit(demand.requiredQuantity, demand.unit)}, disponibles ${demand.availableQuantity}; faltan ${demand.shortageQuantity}. Reparto pendiente de terreno.`,
    ),
    ...(evaluation.deviation !== null ? [`Desviación acumulada: ${quantityWithUnit(evaluation.deviation, unit)}`] : []),
  ];

  const materials: MaterialCardView[] = evaluation.materials.map((material) => {
    const blocks = material.shortages;
    const supplyAssignments = context.assignments
      .filter((assignment) => assignment.requirementId === material.requirementId)
      .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
    const consumptionPerUnit = context.requirements.find((item) => item.requirementId === material.requirementId)?.consumptionPerUnit ?? 1;
    const required = supplyAssignments.reduce((total, assignment) => total + assignment.plannedQuantity * consumptionPerUnit, 0);
    const crew = supplyAssignments[0] && context.crews.find((item) => item.crewId === supplyAssignments[0].crewId);
    const ownerName = crew?.ownerActorId ? context.actorNames.get(crew.ownerActorId) : null;
    const purchaseOrders = context.purchaseOrderLines
      .filter((line) => line.allocations.some((allocation) => allocation.requirementId === material.requirementId))
      .map((line) => ({
        orderId: line.orderId,
        orderStatus: line.orderStatus,
        supplierName: line.supplierId ? context.supplierNames.get(line.supplierId) ?? line.supplierId : null,
        ordered: line.ordered,
        received: line.received,
      }))
      .filter((line): line is MaterialCardView["purchaseOrders"][number] => line.orderId !== null);
    const notice = context.receiptNotices.some((item) =>
      item.materialId === material.materialId && item.workItemId === evaluation.workItemId && item.revision === evaluation.revision,
    );

    return {
      requirementId: material.requirementId,
      materialId: material.materialId,
      name: material.materialName,
      description: material.technicalDescription?.trim() || "Detalle pendiente",
      unit: material.unit,
      status: STATUS_BY_READINESS[material.readiness] ?? "unverified",
      required,
      shortage: material.readiness === "por_verificar" ? null : material.totalShortageQuantity,
      evidence: [
        ...(material.readiness === "por_verificar" ? ["Saldo o evidencia pendiente de verificación."] : []),
        ...blocks.map((block) => `${block.aliasId ?? block.assignmentId}: ${block.shortageQuantity > 0 ? `faltan ${quantityWithUnit(block.shortageQuantity, block.unit)}` : block.coveredByProjection > 0 ? `cubierta con entrega proyectada (${quantityWithUnit(block.coveredByProjection, block.unit)})` : `cubierta con stock (${quantityWithUnit(block.coveredByStock, block.unit)})`} el ${shortDate(block.date)} a las ${block.startTime}`),
        ...material.concurrentDemands.map((demand) => `Demanda simultánea: ${quantityWithUnit(demand.requiredQuantity, demand.unit)}, disponibles ${demand.availableQuantity}; faltan ${demand.shortageQuantity}. Reparto pendiente de terreno.`),
        ...material.restrictions.map((restriction) => restriction.reason),
      ],
      purchaseOrders,
      supplyOwner: material.suppliedBy === "subcontratista"
        ? [ownerName, crew?.organization].filter(Boolean).join(" · ") || "Responsable pendiente"
        : null,
      receiptNotice: material.suppliedBy === "subcontratista" ? (notice ? "sent" : "pending") : null,
    };
  });

  return {
    workItemId: evaluation.workItemId,
    name,
    kind: KIND_BY_KEYWORD.find(([pattern]) => pattern.test(name))?.[1] ?? "other",
    status,
    shortage: quantityWithUnit(evaluation.totalShortageQuantity, unit),
    secondary,
    summary: mainRestriction?.reason ?? FALLBACK_SUMMARY[status],
    details,
    materials,
  };
}
