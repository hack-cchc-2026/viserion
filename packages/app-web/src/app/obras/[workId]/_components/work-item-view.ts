import type { evaluateWorksite } from "@reagenda/agent";
import { shortDate } from "@/lib/format/dates";
import { quantityWithUnit } from "@/lib/format/text";

type Evaluation = Awaited<ReturnType<typeof evaluateWorksite>>[number];

export type WorkItemStatus = "covered" | "at_risk" | "shortage" | "unverified";

export type WorkItemCardView = {
  workItemId: string;
  name: string;
  kind: "paint" | "partition" | "tile" | "trim" | "other";
  status: WorkItemStatus;
  shortage: string;
  secondary: { label: string; value: string; time: string | null } | null;
  summary: string;
  details: string[];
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

  return {
    workItemId: evaluation.workItemId,
    name,
    kind: KIND_BY_KEYWORD.find(([pattern]) => pattern.test(name))?.[1] ?? "other",
    status,
    shortage: quantityWithUnit(evaluation.totalShortageQuantity, unit),
    secondary,
    summary: mainRestriction?.reason ?? FALLBACK_SUMMARY[status],
    details,
  };
}
