import type { PrismaClient } from "@reagenda/db";
import type { DailyPreventiveAnalysisResponse, DailyPreventiveAnalysisWorkResult } from "@reagenda/db/contracts";
import type { ModeloLenguaje } from "../extraer.ts";
import { actorServicioAnalisisDiario } from "../tools/contexto.ts";
import { revisarPreventivamente } from "./revision-preventiva.ts";

/** Procesa todas las obras en orden estable; un fallo no interrumpe el lote. */
export async function procesarAnalisisPreventivoDiario({
  db,
  modelo,
  revisar = (workId) => revisarPreventivamente({ db, modelo, actor: actorServicioAnalisisDiario(workId), origin: "daily" }),
}: {
  db: PrismaClient;
  modelo: ModeloLenguaje;
  revisar?: (workId: string) => ReturnType<typeof revisarPreventivamente>;
}): Promise<DailyPreventiveAnalysisResponse> {
  const works = await db.work.findMany({ select: { workId: true }, orderBy: { workId: "asc" } });
  const results: DailyPreventiveAnalysisWorkResult[] = [];
  for (const { workId } of works) {
    try {
      const review = await revisar(workId);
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
