import "server-only";
import { evaluateWorksite } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import type { WorksiteSnapshot } from "@reagenda/db/contracts";
import { getDailyProgressSummaries } from "@reagenda/db/s7";
import { toWorkItemCard, type WorkItemCardView } from "@/app/obras/[workId]/_components/work-item-view";

/**
 * present-site-manager-briefing 3.2: evaluación de partidas compartida por la vista de la obra y
 * `GET /api/briefing`, para que el informe cuente las mismas partidas que muestra el tablero.
 * Revisión de Oscar para Mike: es la lógica de `app/obras/[workId]/page.tsx`, incluido el contexto de
 * proveedores, cuadrillas y avisos que agregó describe-materials-per-work-item.
 */
export async function loadWorkItemCards(snapshot: WorksiteSnapshot): Promise<WorkItemCardView[]> {
  const { workId } = snapshot;
  const [avisosRecepcionConfirmados, progressSummaries] = await Promise.all([
    prisma.internalNotice.findMany({
      where: { workId, revision: snapshot.revision, kind: "aviso_recepcion_confirmado" },
      select: { workItemId: true, materialId: true, revision: true },
    }),
    getDailyProgressSummaries(workId, snapshot.simulatedNow.slice(0, 10)),
  ]);
  const supplierNames = new Map(snapshot.purchaseOrderLines
    .filter((line): line is typeof line & { supplierId: string; supplierName: string } =>
      line.supplierId !== null && Boolean(line.supplierName))
    .map((line) => [line.supplierId, line.supplierName]));
  const actorNames = new Map(snapshot.actors.map((actor) => [actor.actorId, actor.personaName]));
  const progresoPorPartida = Object.fromEntries(
    progressSummaries.map((item) => [item.workItemId, { progress: item.progress, deviation: item.deviation }]),
  );
  const evaluations = await evaluateWorksite({ db: prisma, snapshot, avisosRecepcionConfirmados, progresoPorPartida });
  return evaluations.map((evaluation) => {
    const progress = progressSummaries.find((summary) => summary.workItemId === evaluation.workItemId);
    return toWorkItemCard(
      evaluation,
      snapshot.workItems.find((workItem) => workItem.workItemId === evaluation.workItemId),
      progress && {
        dailyPlannedQuantity: progress.dailyPlannedQuantity ?? null,
        plannedProgress: progress.plannedProgress ?? null,
        executedQuantity: progress.executedQuantity ?? null,
      },
      {
        purchaseOrderLines: snapshot.purchaseOrderLines,
        supplierNames,
        assignments: snapshot.plan.filter((assignment) => assignment.workItemId === evaluation.workItemId),
        requirements: snapshot.requirements,
        crews: snapshot.crews,
        actorNames,
        receiptNotices: avisosRecepcionConfirmados,
      },
    );
  });
}
