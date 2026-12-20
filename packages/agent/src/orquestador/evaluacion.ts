// Cuenta de S1 para una línea con su compromiso vigente: arma la ReadinessEvaluation que
// consumen el chat y S4 a partir del núcleo calcularCobertura de Seba. Determinista.
// [R] Restricciones, avance y semáforo completo siguen en S1 (monitor-partida-readiness 1.1).
import type { ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import { calcularCobertura } from "@reagenda/engine/cobertura";
import type { Compromiso } from "../compromiso.ts";
import { entregasDelCompromiso } from "../entregas.ts";

export function evaluarLinea(
  obra: WorksiteSnapshot,
  lineId: string,
  vigente: Compromiso | null,
  { revision, evaluatedAt }: { revision: number; evaluatedAt: string },
): ReadinessEvaluation | null {
  const linea = obra.purchaseOrderLines.find((l) => l.lineId === lineId);
  const requerimiento = linea && obra.requirements.find((r) => linea.allocations.some((a) => a.requirementId === r.requirementId));
  if (!linea || !requerimiento) return null;
  const asignaciones = obra.plan.filter((p) => p.requirementId === requerimiento.requirementId);
  if (!asignaciones.length) return null;
  const stock = obra.inventory.find((i) => i.materialId === requerimiento.materialId && i.unit === requerimiento.unit);
  const fisico = stock?.onHand ?? 0;
  const { bloques, faltanteTotal } = calcularCobertura({
    asignaciones,
    requerimiento,
    stockLibre: Math.max(0, fisico - (stock?.reserved ?? []).reduce((t, r) => t + r.quantity, 0)),
    entregas: entregasDelCompromiso(vigente, { requerimiento, control: obra.control }),
  });
  return {
    contractVersion: obra.contractVersion,
    workId: obra.workId,
    workItemId: requerimiento.workItemId,
    revision,
    evaluatedAt,
    readiness: faltanteTotal > 0 ? "rojo" : "verde",
    progress: null,
    deviation: null,
    physicalStockOnHand: stock?.onHand ?? null,
    materials: [{
      requirementId: requerimiento.requirementId,
      materialId: requerimiento.materialId,
      materialName: requerimiento.materialName,
      technicalDescription: requerimiento.technicalDescription,
      unit: requerimiento.unit,
      suppliedBy: requerimiento.suppliedBy,
      readiness: faltanteTotal > 0 ? "rojo" : "verde",
      totalShortageQuantity: faltanteTotal,
      shortages: bloques,
      concurrentDemands: [],
      restrictions: [],
    }],
    totalShortageQuantity: faltanteTotal,
    shortages: bloques,
    restrictions: [],
    evidence: {
      workId: obra.workId,
      revision,
      source: "motor_reglas_s1",
      sourceRecordId: `EVAL-${requerimiento.workItemId}-REV${revision}`,
      observedAt: evaluatedAt,
      receivedAt: evaluatedAt,
      reportedBy: "motor",
      verificationStatus: "verificado",
      validUntil: null,
    },
  };
}
