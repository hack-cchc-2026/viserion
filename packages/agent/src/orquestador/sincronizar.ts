import type { PrismaClient } from "@reagenda/db";
import type { ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { evaluateWorksite } from "./supply.ts";
import { z } from "zod";

export type SynchronizedWorksite =
  | { status: "obra_no_encontrada" }
  | { status: "desfasada"; before: WorksiteSnapshot; current: WorksiteSnapshot; evaluations: ReadinessEvaluation[] }
  | { status: "vigente" | "pausada"; snapshot: WorksiteSnapshot; evaluations: ReadinessEvaluation[] };

/** Evalúa una instantánea y la valida otra vez contra Prisma antes de compartirla con el agente. */
export async function synchronizeWorksite(db: PrismaClient, workId: string): Promise<SynchronizedWorksite> {
  const before = await getCurrentWorksite(workId, db);
  if (!before) return { status: "obra_no_encontrada" };
  const evaluations = await evaluateWorksite({ db, snapshot: before });
  const current = await getCurrentWorksite(workId, db);
  if (!current) return { status: "obra_no_encontrada" };
  const stable = before.revision === current.revision && before.planVersion === current.planVersion && before.control.agentPaused === current.control.agentPaused;
  if (!stable) return { status: "desfasada", before, current, evaluations };
  return { status: current.control.agentPaused ? "pausada" : "vigente", snapshot: current, evaluations };
}

export function projectReviewSync(sync: Exclude<SynchronizedWorksite, { status: "obra_no_encontrada" }>) {
  const snapshot = sync.status === "desfasada" ? sync.current : sync.snapshot;
  const evaluated = sync.status === "desfasada" ? sync.before : snapshot;
  return {
    workId: snapshot.workId, revision: snapshot.revision, planVersion: snapshot.planVersion,
    agentPaused: snapshot.control.agentPaused, evaluatedRevision: evaluated.revision,
    evaluatedPlanVersion: evaluated.planVersion, isCurrent: sync.status !== "desfasada",
    evaluations: sync.status === "desfasada" ? [] : sync.evaluations,
  };
}

type ReviewSync = ReturnType<typeof projectReviewSync>;
export type ReviewTransport = (workId: string) => Promise<ReviewSync>;
export type ReviewState = { consultar: ReviewTransport; vigente?: ReviewSync };

export const consultarRevisionHttp: ReviewTransport = async (workId) => {
  const origin = process.env.LEADWAY_REVIEWS_ORIGIN?.trim() || "http://127.0.0.1:4820";
  const token = process.env.DAILY_ANALYSIS_SERVICE_TOKEN?.trim();
  if (!token) throw new Error("Falta configurar la credencial del transporte interno de revisión.");
  const response = await fetch(new URL("/api/reviews", origin), {
    method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5000),
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ mode: "synchronize", workId }),
  });
  if (!response.ok) throw new Error(`La revisión respondió con estado ${response.status}.`);
  const envelope = z.object({
    workId: z.literal(workId), revision: z.number().int().positive(), planVersion: z.number().int().positive(),
    agentPaused: z.boolean(), evaluatedRevision: z.number().int().positive(), evaluatedPlanVersion: z.number().int().positive(),
    isCurrent: z.boolean(), evaluations: z.array(z.object({
      workId: z.literal(workId), revision: z.number().int().positive(), workItemId: z.string(),
      totalShortageQuantity: z.number().nonnegative(), shortages: z.array(z.unknown()),
    }).passthrough()),
  }).parse(await response.json());
  if (envelope.isCurrent && (envelope.revision !== envelope.evaluatedRevision || envelope.planVersion !== envelope.evaluatedPlanVersion ||
    envelope.evaluations.some((evaluation) => evaluation.revision !== envelope.revision))) {
    throw new Error("La respuesta de revisión no corresponde al plan evaluado.");
  }
  // La ruta valida cada evaluación completa con readinessEvaluationSchema antes de enviarla.
  return { ...envelope, evaluations: envelope.evaluations as unknown as ReadinessEvaluation[] };
};

/** El chat ya autenticó y acotó la obra. Si el transporte falla, lee la misma proyección local. */
export async function consultarRevisionChat(db: PrismaClient, workId: string, consultar = consultarRevisionHttp) {
  try {
    return await consultar(workId);
  } catch {
    const sync = await synchronizeWorksite(db, workId);
    if (sync.status === "obra_no_encontrada") throw new Error("La obra no está disponible.");
    return projectReviewSync(sync);
  }
}
