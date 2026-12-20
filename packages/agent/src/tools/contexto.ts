// Contexto de ejecución inyectado por el servidor y traza auditable en AuditEventRecord (S5).
// Identidad, rol, obra y conformidad externa vienen exclusivamente del servidor: nunca del modelo.
import type { PrismaClient } from "@reagenda/db";
import type { CanonicalRole, WorksiteSnapshot } from "@reagenda/db/contracts";
import type { ModeloLenguaje } from "../extraer.ts";
import type { CanalProveedor } from "../canales/proveedor.ts";
import type { ReviewState } from "../orquestador/sincronizar.ts";

export const NOMBRES_HERRAMIENTAS = [
  "contactar_proveedores",
  "interpretar_respuesta_proveedor",
  "evaluar_cuadrillas",
  "redistribuir_carga",
  "confirmar_propuesta",
  "notificar_usuarios",
  "listar_ordenes_compra",
  "revisar_partidas",
] as const;

export type NombreHerramienta = (typeof NOMBRES_HERRAMIENTAS)[number];

export const ETIQUETAS_HERRAMIENTAS: Record<NombreHerramienta, string> = {
  contactar_proveedores: "Contactar proveedores",
  interpretar_respuesta_proveedor: "Interpretar respuesta",
  evaluar_cuadrillas: "Evaluar cuadrillas",
  redistribuir_carga: "Redistribuir carga",
  confirmar_propuesta: "Confirmar propuesta",
  notificar_usuarios: "Notificar usuarios",
  listar_ordenes_compra: "Listar órdenes de compra",
  revisar_partidas: "Sincronizar estado de partidas",
};

/** Categorías admitidas por `auditLogResponseSchema` en `v1.1.schemas.ts`. */
export type CategoriaAuditoria =
  | "carga"
  | "aviso"
  | "consulta"
  | "compromiso"
  | "evaluacion"
  | "propuesta"
  | "decision"
  | "plan"
  | "control";

export type ModoEjecucionAgente = "review" | "terrain_correction" | "confirm";

export const PRINCIPAL_ANALISIS_DIARIO = {
  actorId: "daily-analysis-service",
  principal: "daily-analysis",
} as const;

export type ActorEjecucionAgente =
  | { actorId: string; role: CanonicalRole }
  | typeof PRINCIPAL_ANALISIS_DIARIO;

export type ActorRevision = ActorEjecucionAgente & { workId: string };

export const actorServicioAnalisisDiario = (workId: string): ActorRevision => ({
  ...PRINCIPAL_ANALISIS_DIARIO,
  workId,
});

export const esPrincipalAnalisisDiario = (
  actor: ActorEjecucionAgente,
): actor is typeof PRINCIPAL_ANALISIS_DIARIO => "principal" in actor && actor.principal === "daily-analysis";

export const puedeActuarComoTerreno = (actor: ActorEjecucionAgente): boolean =>
  "role" in actor && actor.role === "site_manager";

export type ConformidadSubcontratistaVerificada = {
  actorId: string;
  confirmedAt: string;
  reason: string;
  action?: "confirmar_cuadrilla" | "declinar_cuadrilla";
};

export type RegistroInvocacionTool = {
  tool: NombreHerramienta;
  outcome: string;
  summary: string;
  blocked: boolean;
  occurredAt: string;
  revision: number;
  planVersion: number;
};

export type EstadisticasEjecucionAgente = {
  consultas: number;
  compromisos: number;
  propuestas: number;
  notificaciones: number;
};

export type ContextoEjecucionAgente = {
  db: PrismaClient;
  modelo: ModeloLenguaje;
  workId: string;
  actor: ActorEjecucionAgente;
  mode: ModoEjecucionAgente;
  modelId: string;
  subcontractorConfirmation?: ConformidadSubcontratistaVerificada;
  /** add-live-multiuser-chat: canal externo del proveedor. Sin él, la consulta se registra sin entregarse. */
  canal?: CanalProveedor;
  /**
   * present-site-manager-briefing 2.2: aviso de avance para mostrar en vivo qué herramienta se usa.
   * Revisión de Oscar para Nico: solo se llama con invocaciones reales no bloqueadas; no cambia la traza.
   */
  alAvanzar?: (herramienta: NombreHerramienta) => void;
  traza: RegistroInvocacionTool[];
  estadisticas: EstadisticasEjecucionAgente;
  secuencia: number;
  revisionApi?: ReviewState;
  chatRequestId?: string;
};

type EstadoEjecucion = Pick<ContextoEjecucionAgente, "traza" | "estadisticas" | "secuencia">;
export type ContextoHerramientas = Omit<ContextoEjecucionAgente, "modelo"> & { modelo?: ModeloLenguaje };

export function crearContextoAgente<T extends Omit<ContextoHerramientas, keyof EstadoEjecucion>>(
  params: T,
): T & EstadoEjecucion {
  return {
    ...params,
    traza: [],
    estadisticas: { consultas: 0, compromisos: 0, propuestas: 0, notificaciones: 0 },
    secuencia: 0,
  };
}

export function esErrorDuplicadoPrisma(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";
}

export type EntradaTrazaTool = {
  obra: Pick<WorksiteSnapshot, "workId" | "revision" | "planVersion" | "simulatedNow">;
  tool: NombreHerramienta;
  category: CategoriaAuditoria;
  workItemId: string;
  proposalId?: string | null;
  outcome: string;
  summary: string;
  reason?: string | null;
  blocked?: boolean;
  occurredAt?: string;
  eventKey?: string;
};

/**
 * Registra una invocación de herramienta en `AuditEventRecord` de forma idempotente (S5).
 * Usa exclusivamente categorías válidas de `auditLogResponseSchema`.
 */
export async function registrarTrazaTool(
  ctx: ContextoHerramientas,
  entrada: EntradaTrazaTool,
): Promise<boolean> {
  ctx.secuencia += 1;
  const occurredAt = entrada.occurredAt ?? entrada.obra.simulatedNow;
  const clave =
    entrada.eventKey ??
    `R${entrada.obra.revision}-P${entrada.obra.planVersion}-${entrada.outcome}-${ctx.secuencia}`;
  const eventId = `EVT-TOOL-${entrada.tool.toUpperCase()}-${entrada.obra.workId}-${clave}`;
  const blocked = entrada.blocked ?? false;
  if (!blocked) ctx.alAvanzar?.(entrada.tool);

  ctx.traza.push({
    tool: entrada.tool,
    outcome: entrada.outcome,
    summary: entrada.summary,
    blocked,
    occurredAt,
    revision: entrada.obra.revision,
    planVersion: entrada.obra.planVersion,
  });

  const evidence = {
    workId: entrada.obra.workId,
    revision: entrada.obra.revision,
    source: `agente_tools:${ctx.modelId}`,
    sourceRecordId: eventId,
    observedAt: occurredAt,
    receivedAt: occurredAt,
    reportedBy: "agente",
    verificationStatus: "verificado" as const,
    validUntil: null,
  };

  try {
    await ctx.db.auditEventRecord.create({
      data: {
        eventId,
        workId: entrada.obra.workId,
        workItemId: entrada.workItemId,
        proposalId: entrada.proposalId ?? null,
        revision: entrada.obra.revision,
        category: entrada.category,
        actorId: "agente",
        role: "agent",
        action: `tool:${entrada.tool}`,
        summary: entrada.summary,
        reason: entrada.reason ?? null,
        occurredAt,
        evidenceJson: JSON.stringify(evidence),
        resultingPlanVersion: entrada.obra.planVersion,
      },
    });
    return true;
  } catch (error) {
    if (esErrorDuplicadoPrisma(error)) return false;
    throw error;
  }
}
