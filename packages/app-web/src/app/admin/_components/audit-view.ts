import type { HistoryEntry } from "@/components/admin/HistoryTimeline";
import type { AuditEvent, AuditLogView } from "@/lib/contracts/admin.schemas";
import { timeOf } from "@/lib/format/dates";

const AGENT_NAME = "Leadway";

const categoryLabels: Record<AuditEvent["category"], string> = {
  carga: "Carga de obra",
  consulta: "Consulta",
  compromiso: "Respuesta",
  evaluacion: "Cálculo",
  propuesta: "Propuesta",
  decision: "Decisión",
  plan: "Plan",
  control: "Control",
  aviso: "Aviso",
};

const pauseActions = new Set(["pausar_agente", "reanudar_agente"]);
const TOOL_PREFIX = "tool:";
const TOOL_LABELS: Record<string, string> = {
  contactar_proveedores: "Consultar al proveedor",
  interpretar_respuesta_proveedor: "Leer la respuesta del proveedor",
  evaluar_cuadrillas: "Calcular faltantes",
  redistribuir_carga: "Buscar otro trabajo",
  confirmar_propuesta: "Registrar una decisión",
  notificar_usuarios: "Enviar un aviso",
  listar_ordenes_compra: "Listar órdenes de compra",
};

const isTool = (event: AuditEvent) => event.action.startsWith(TOOL_PREFIX);

function toolOf(event: AuditEvent): HistoryEntry["tool"] {
  if (!isTool(event)) return undefined;
  const code = event.action.slice(TOOL_PREFIX.length);
  const label = TOOL_LABELS[code] ?? "Acción del agente";
  const blocked =
    event.eventId.includes("-bloqueada") ||
    event.eventId.includes("-linea_invalida") ||
    /bloquead|en pausa|requiere aprobaci|sin permiso|no puede/i.test(`${event.summary} ${event.reason ?? ""}`);
  return { label, blocked };
}

function twinOf(events: AuditEvent[], index: number, used: Set<number>): number {
  const tool = events[index];
  for (let i = index - 1; i >= 0 && events[i].occurredAt === tool.occurredAt; i -= 1) {
    const candidate = events[i];
    if (used.has(i) || isTool(candidate) || candidate.role !== "agent") continue;
    if (candidate.workItemId !== tool.workItemId) continue;
    if (candidate.category === tool.category || tool.category === "control") return i;
  }
  return -1;
}

function detailOf(reason: string | null): string | undefined {
  const text = reason?.replace(/\s*\(RN\d+\)/g, "").trim();
  if (!text || text.startsWith("{") || /^[a-z0-9_]+$/.test(text)) return undefined;
  return `Motivo: ${text}`;
}

export function actorName(log: AuditLogView, event: AuditEvent) {
  if (event.role === "agent") return AGENT_NAME;
  return log.actors.find((actor) => actor.actorId === event.actorId)?.personaName ?? event.actorId;
}

export function toHistoryEntries(log: AuditLogView): HistoryEntry[] {
  const corrected = new Set(
    log.events.filter((event) => event.action === "corregir" && event.proposalId).map((event) => event.proposalId),
  );

  const entries: (HistoryEntry | null)[] = log.events.map((event) => ({
    id: event.eventId,
    actor: actorName(log, event),
    time: timeOf(event.occurredAt),
    kind: categoryLabels[event.category],
    summary: event.summary,
    detail: detailOf(event.reason),
    planVersion: event.resultingPlanVersion,
    superseded: event.category === "propuesta" && corrected.has(event.proposalId),
    tool: toolOf(event),
  }));

  const used = new Set<number>();
  log.events.forEach((event, index) => {
    if (!isTool(event)) return;
    const twin = twinOf(log.events, index, used);
    const target = twin >= 0 ? entries[twin] : null;
    if (!target) return;
    used.add(twin);
    target.tool = toolOf(event);
    target.detail ??= detailOf(event.reason);
    entries[index] = null;
  });

  return entries.filter((entry): entry is HistoryEntry => entry !== null);
}

export function lastPauseChange(log: AuditLogView) {
  const event = log.events.findLast((item) => pauseActions.has(item.action));
  if (!event) return null;
  return { by: actorName(log, event), at: timeOf(event.occurredAt) };
}

export function agentStateLabel(paused: boolean) {
  return paused ? "agente en pausa" : "agente activo";
}
