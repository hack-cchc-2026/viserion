import type { PrismaClient } from "@reagenda/db";
import type { DailyPreventiveAnalysisResponse, DailyPreventiveAnalysisWorkResult } from "@reagenda/db/contracts";
import type { ModeloLenguaje } from "../extraer.ts";
import { actorServicioAnalisisDiario } from "../tools/contexto.ts";
import { revisarPreventivamente } from "./revision-preventiva.ts";
import { consultarRevisionHttp, type ReviewState, type ReviewTransport } from "./sincronizar.ts";
import { getCurrentWorksite } from "@reagenda/db/s0";

const registrarSincronizacionDiaria = async (db: PrismaClient, snapshot: NonNullable<Awaited<ReturnType<typeof getCurrentWorksite>>>, sync: Awaited<ReturnType<ReviewTransport>>) => {
  const eventId = `EVT-SYNC-DIARIO-${snapshot.workId}-R${snapshot.revision}-P${snapshot.planVersion}`;
  try {
    await db.auditEventRecord.create({
      data: {
        eventId,
        workId: snapshot.workId,
        workItemId: snapshot.workItems[0]?.workItemId ?? "OBRA",
        proposalId: null,
        revision: snapshot.revision,
        category: "evaluacion",
        actorId: "daily-analysis-service",
        role: "agent",
        action: "sincronizar_partidas",
        summary: sync.agentPaused
          ? `Estado diario sincronizado en plan v${snapshot.planVersion}; la obra está pausada.`
          : `Estado diario sincronizado en revisión ${snapshot.revision}, plan v${snapshot.planVersion}; ${sync.evaluations.length} partidas evaluadas.`,
        reason: null,
        occurredAt: snapshot.simulatedNow,
        evidenceJson: JSON.stringify({ workId: snapshot.workId, revision: snapshot.revision, source: "daily_analysis", sourceRecordId: eventId, observedAt: snapshot.simulatedNow, receivedAt: snapshot.simulatedNow, reportedBy: "agente", verificationStatus: "verificado" }),
        resultingPlanVersion: snapshot.planVersion,
      },
    });
  } catch (error) {
    if (typeof error !== "object" || error === null || (error as { code?: string }).code !== "P2002") throw error;
  }
};

/** Procesa todas las obras en orden estable; un fallo no interrumpe el lote. */
export async function procesarAnalisisPreventivoDiario({
  db,
  modelo,
  consultar = consultarRevisionHttp,
  revisar = (workId, revisionApi) =>
    revisarPreventivamente({ db, modelo, actor: actorServicioAnalisisDiario(workId), revisionApi, origin: "daily" }),
}: {
  db: PrismaClient;
  modelo: ModeloLenguaje;
  consultar?: ReviewTransport;
  revisar?: (workId: string, revisionApi: ReviewState) => ReturnType<typeof revisarPreventivamente>;
}): Promise<DailyPreventiveAnalysisResponse> {
  const works = await db.work.findMany({ select: { workId: true }, orderBy: { workId: "asc" } });
  const results: DailyPreventiveAnalysisWorkResult[] = [];
  for (const { workId } of works) {
    try {
      const sync = await consultar(workId);
      const snapshot = await getCurrentWorksite(workId, db);
      if (!snapshot || !sync.isCurrent || sync.workId !== workId || sync.revision !== snapshot.revision ||
        sync.planVersion !== snapshot.planVersion || sync.agentPaused !== snapshot.control.agentPaused) {
        results.push({ workId, status: "failed", ptabDispatch: "failed" });
        continue;
      }
      await registrarSincronizacionDiaria(db, snapshot, sync);
      if (sync.agentPaused) {
        results.push({ workId, status: "paused", ptabDispatch: "paused" });
        continue;
      }
      const review = await revisar(workId, { consultar, vigente: sync });
      results.push({
        workId,
        status: review.ok ? (review.ptabDispatch === "paused" ? "paused" : "completed") : "failed",
        ptabDispatch: review.ptabDispatch,
      });
    } catch {
      results.push({ workId, status: "failed", ptabDispatch: "failed" });
    }
  }
  return { results };
}
