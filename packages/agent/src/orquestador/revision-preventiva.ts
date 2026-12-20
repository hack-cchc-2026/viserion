import type { PrismaClient } from "@reagenda/db";
import { reviewPtabDispatch, reviewSupplyRestrictions } from "@reagenda/db/s1";
import { revisarObra, type ActorRevision, type ResultadoRevision } from "./revisar.ts";
import type { ModeloLenguaje } from "../extraer.ts";
import type { CorredorHerramientas } from "../tools/ejecutor.ts";
import type { ReviewState } from "./sincronizar.ts";

export type ResultadoRevisionPreventiva = {
  ok: true;
  status: 200;
  ptabDispatch: "completed" | "not_applicable" | "paused";
  revision: Extract<ResultadoRevision, { ok: true }>;
} | { ok: false; status: number; error: string; ptabDispatch: "failed" | "paused" };

/** Composición única de S1 y el análisis agéntico para revisión manual y diaria. */
export async function revisarPreventivamente({
  db,
  actor,
  modelo,
  runner,
  revisionApi,
  revisarDespacho = reviewPtabDispatch,
  revisarSuministros = reviewSupplyRestrictions,
}: {
  db: PrismaClient;
  actor: ActorRevision;
  modelo: ModeloLenguaje;
  runner?: CorredorHerramientas;
  revisionApi?: ReviewState;
  revisarDespacho?: typeof reviewPtabDispatch;
  revisarSuministros?: typeof reviewSupplyRestrictions;
}): Promise<ResultadoRevisionPreventiva> {
  const work = await db.work.findUnique({ where: { workId: actor.workId }, select: { agentPaused: true } });
  if (!work) return { ok: false, status: 404, error: "La obra no existe.", ptabDispatch: "failed" };
  if (work.agentPaused) return { ok: true, status: 200, ptabDispatch: "paused", revision: { ok: true, consultas: 0, compromisos: 0, propuestas: 0 } };

  const requirement = await db.materialRequirement.findUnique({
    where: { workId_requirementId: { workId: actor.workId, requirementId: "REQ-PTAB-PLANCHAS" } },
    select: { workItemId: true },
  });
  const ptabDispatch = !requirement
    ? "not_applicable"
    : (await revisarDespacho(actor.workId, db)).ok
      ? "completed"
      : "failed";
  if (ptabDispatch === "failed") {
    return { ok: false, status: 422, error: "No se pudo revisar el despacho de P-TAB.", ptabDispatch };
  }

  const supply = await revisarSuministros(actor.workId, db);
  if (!supply.ok) {
    return { ok: false, status: supply.status, error: "No se pudieron revisar las restricciones de compra y recepción.", ptabDispatch: "failed" };
  }

  const revision = await revisarObra({ db, modelo, actor, usarHerramientas: true, runner, revisionApi });
  if (!revision.ok) {
    return revision.status === 409
      ? { ok: true, status: 200, ptabDispatch: "paused", revision: { ok: true, consultas: 0, compromisos: 0, propuestas: 0 } }
      : { ok: false, status: revision.status, error: revision.error, ptabDispatch: "failed" };
  }
  return { ok: true, status: 200, ptabDispatch, revision };
}
