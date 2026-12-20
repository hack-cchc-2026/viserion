import type { PrismaClient } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { reviewPtabDispatch, reviewSupplyRestrictions } from "@reagenda/db/s1";
import { revisarObra, type ActorRevision, type ResultadoRevision } from "./revisar.ts";
import { grupoDelPaso, ordenarGrupos, type GrupoHerramienta, type PasoRevision } from "./pasos-revision.ts";
import type { ModeloLenguaje } from "../extraer.ts";
import type { CanalProveedor } from "../canales/proveedor.ts";
import type { CorredorHerramientas } from "../tools/ejecutor.ts";
import { esErrorDuplicadoPrisma } from "../tools/contexto.ts";
import { partidaEnFoco, siguienteInstante } from "../tools/foco.ts";
import type { ReviewState } from "./sincronizar.ts";

export type ResultadoRevisionPreventiva = {
  ok: true;
  status: 200;
  ptabDispatch: "completed" | "not_applicable" | "paused";
  revision: Extract<ResultadoRevision, { ok: true }>;
} | { ok: false; status: number; error: string; ptabDispatch: "failed" | "paused" };

/** present-site-manager-briefing 2.1: quién pidió la revisión (corrida diaria, al entrar o «Revisar ahora»). */
export type OrigenRevision = "daily" | "entry" | "manual";

export const ACCION_REVISION_TERMINADA = "revision_terminada";
export const ACCION_REVISION_FALLIDA = "revision_fallida";

export type EvidenciaRevision = {
  origin: OrigenRevision;
  requestedBy: string;
  groups: GrupoHerramienta[];
  consultas: number;
  compromisos: number;
  propuestas: number;
  avisos: number;
  error?: string;
};

/**
 * present-site-manager-briefing 2.1 (design.md, decisión 1): deja en `AuditEventRecord` que la revisión
 * terminó o falló, con la revisión de la obra al cerrar. Sin modelo nuevo en `schema.prisma`.
 */
async function registrarCierre(
  db: PrismaClient,
  actor: ActorRevision,
  action: typeof ACCION_REVISION_TERMINADA | typeof ACCION_REVISION_FALLIDA,
  evidencia: EvidenciaRevision,
): Promise<void> {
  const obra = await getCurrentWorksite(actor.workId, db);
  if (!obra) return;
  const previas = await db.auditEventRecord.count({ where: { workId: obra.workId, revision: obra.revision, action } });
  const occurredAt = await siguienteInstante(db, obra);
  const workItemId = await partidaEnFoco(db, obra);
  // Dos corridas simultáneas (lote diario y tick) pueden contar lo mismo: se prueba el número siguiente.
  for (let intento = 1; intento <= 5; intento++) {
    const eventId = `EVT-${action.toUpperCase()}-${obra.workId}-R${obra.revision}-${previas + intento}`;
    try {
      await db.auditEventRecord.create({
        data: {
          eventId,
          workId: obra.workId,
          workItemId,
          proposalId: null,
          revision: obra.revision,
          category: "control",
          actorId: "agente",
          role: "agent",
          action,
          summary:
            action === ACCION_REVISION_TERMINADA
              ? `Revisión preventiva terminada (${evidencia.origin}).`
              : `Revisión preventiva incompleta (${evidencia.origin}).`,
          reason: evidencia.error ?? null,
          occurredAt,
          evidenceJson: JSON.stringify({
            workId: obra.workId,
            revision: obra.revision,
            source: "revision_preventiva",
            sourceRecordId: eventId,
            observedAt: occurredAt,
            receivedAt: occurredAt,
            reportedBy: "agente",
            verificationStatus: "verificado",
            validUntil: null,
            ...evidencia,
          }),
          resultingPlanVersion: obra.planVersion,
        },
      });
      return;
    } catch (error) {
      if (!esErrorDuplicadoPrisma(error)) throw error;
    }
  }
}

/** El registro del cierre informa a la pantalla; si falla, la revisión ya hecha no se da por fallida. */
async function registrarCierreSeguro(...args: Parameters<typeof registrarCierre>): Promise<void> {
  try {
    await registrarCierre(...args);
  } catch (error) {
    console.error("[revision-preventiva] no se registró el cierre:", error instanceof Error ? error.message : "error");
  }
}

/** Composición única de S1 y el análisis agéntico para revisión manual y diaria. */
export async function revisarPreventivamente({
  db,
  actor,
  modelo,
  runner,
  revisionApi,
  revisarDespacho = reviewPtabDispatch,
  revisarSuministros = reviewSupplyRestrictions,
  origin = "manual",
  alAvanzar,
  enviar,
}: {
  db: PrismaClient;
  actor: ActorRevision;
  modelo: ModeloLenguaje;
  runner?: CorredorHerramientas;
  revisionApi?: ReviewState;
  revisarDespacho?: typeof reviewPtabDispatch;
  revisarSuministros?: typeof reviewSupplyRestrictions;
  /** present-site-manager-briefing 2.1 */
  origin?: OrigenRevision;
  /** present-site-manager-briefing 2.2: avisa cada paso real (fase fija o herramienta). */
  alAvanzar?: (paso: PasoRevision) => void;
  /** Envío al proveedor inyectable (pruebas sin red). Por omisión, el canal del entorno. */
  enviar?: CanalProveedor["enviar"];
}): Promise<ResultadoRevisionPreventiva> {
  const work = await db.work.findUnique({ where: { workId: actor.workId }, select: { agentPaused: true } });
  if (!work) return { ok: false, status: 404, error: "La obra no existe.", ptabDispatch: "failed" };
  if (work.agentPaused) return { ok: true, status: 200, ptabDispatch: "paused", revision: { ok: true, consultas: 0, compromisos: 0, propuestas: 0 } };

  const grupos: Array<GrupoHerramienta | null> = [];
  const avanzar = (paso: PasoRevision) => {
    grupos.push(grupoDelPaso(paso));
    alAvanzar?.(paso);
  };
  let avisos = 0;
  const cierre = (extra: Partial<EvidenciaRevision> = {}): EvidenciaRevision => ({
    origin,
    requestedBy: actor.actorId,
    groups: ordenarGrupos(grupos),
    consultas: 0,
    compromisos: 0,
    propuestas: 0,
    avisos,
    ...extra,
  });
  const fallar = async (status: number, error: string): Promise<ResultadoRevisionPreventiva> => {
    await registrarCierreSeguro(db, actor, ACCION_REVISION_FALLIDA, cierre({ error }));
    return { ok: false, status, error, ptabDispatch: "failed" };
  };

  const requirement = await db.materialRequirement.findUnique({
    where: { workId_requirementId: { workId: actor.workId, requirementId: "REQ-PTAB-PLANCHAS" } },
    select: { workItemId: true },
  });
  if (requirement) avanzar("despacho");
  const ptabDispatch = !requirement
    ? "not_applicable"
    : (await revisarDespacho(actor.workId, db)).ok
      ? "completed"
      : "failed";
  if (ptabDispatch === "failed") return fallar(422, "No se pudo revisar el despacho de P-TAB.");

  avanzar("suministros");
  const supply = await revisarSuministros(actor.workId, db);
  if (!supply.ok) return fallar(supply.status, "No se pudieron revisar las restricciones de compra y recepción.");
  avisos = supply.notices ?? 0;
  if (avisos > 0) avanzar("avisos_internos");

  avanzar("agente");
  const revision = await revisarObra({
    db, modelo, actor, usarHerramientas: true, runner, revisionApi, alAvanzar: avanzar, ...(enviar ? { enviar } : {}),
  });
  if (!revision.ok) {
    return revision.status === 409
      ? { ok: true, status: 200, ptabDispatch: "paused", revision: { ok: true, consultas: 0, compromisos: 0, propuestas: 0 } }
      : fallar(revision.status, revision.error);
  }
  await registrarCierreSeguro(
    db,
    actor,
    ACCION_REVISION_TERMINADA,
    cierre({ consultas: revision.consultas, compromisos: revision.compromisos, propuestas: revision.propuestas }),
  );
  return { ok: true, status: 200, ptabDispatch, revision };
}
