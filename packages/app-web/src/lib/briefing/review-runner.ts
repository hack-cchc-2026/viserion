import "server-only";
import { crearModelo, grupoDelPaso, revisarPreventivamente, textoDelPaso, type OrigenRevision } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import type { CanonicalRole } from "@reagenda/db/contracts";
import { reviewDailyProgressDeadline } from "@reagenda/db/s7";
import type { ReviewEnd, ReviewStep } from "@/lib/contracts/briefing.schemas";
import { createReviewRegistry, followRun, type Run } from "./review-registry";

// present-site-manager-briefing 3.2 (design.md, decisión 4). El registro vive en memoria del proceso
// (suficiente para la demo con un servidor); `globalThis` lo conserva entre recargas de desarrollo.
// La revisión corre desacoplada de la solicitud HTTP, así termina aunque el cliente se desconecte.

type Registry = ReturnType<typeof createReviewRegistry<ReviewStep, ReviewEnd>>;
const store = globalThis as typeof globalThis & { __leadwayReviewRegistry?: Registry };
const registry = (store.__leadwayReviewRegistry ??= createReviewRegistry<ReviewStep, ReviewEnd>());

export type ReviewRun = Run<ReviewStep, ReviewEnd>;
export const isReviewRunning = (workId: string) => registry.isRunning(workId);
export const followReview = (run: ReviewRun) => followRun(run);

type Actor = { actorId: string; role: CanonicalRole; workId: string };
type StartResult = { ok: true; run: ReviewRun } | { ok: false; status: number; error: string };

const BUSY = "Leadway ya está revisando esta obra.";

export async function startReview(actor: Actor, origin: OrigenRevision): Promise<StartResult> {
  if (registry.isRunning(actor.workId)) return { ok: false, status: 409, error: BUSY };
  const work = await prisma.work.findUnique({ where: { workId: actor.workId }, select: { agentPaused: true } });
  if (!work) return { ok: false, status: 404, error: "La obra no existe." };
  if (work.agentPaused) return { ok: false, status: 409, error: "El agente está en pausa. No reviso hasta que administración me reanude." };
  const modelo = crearModelo();
  if (!modelo) return { ok: false, status: 503, error: "El intérprete no está configurado en el servidor." };

  // `claim` vuelve a mirar y registra sin esperas de por medio: dos pestañas no pasan juntas.
  const run = registry.claim(actor.workId, async (push) => {
    try {
      const deadline = await reviewDailyProgressDeadline({ workId: actor.workId });
      if (!deadline.ok) return { ok: false, error: "No se pudo revisar el cierre del parte diario." };
      const result = await revisarPreventivamente({
        db: prisma,
        modelo,
        actor,
        origin,
        alAvanzar: (paso) => push({ step: paso, text: textoDelPaso(paso), group: grupoDelPaso(paso) }),
      });
      return result.ok ? { ok: true } : { ok: false, error: result.error };
    } catch (error) {
      console.error("[briefing] revisión fallida:", error instanceof Error ? error.message : "error");
      return { ok: false, error: "No pude terminar la revisión. No cambié nada del plan." };
    }
  });
  return run ? { ok: true, run } : { ok: false, status: 409, error: BUSY };
}
