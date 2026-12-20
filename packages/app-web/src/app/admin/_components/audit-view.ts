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
  contactar_proveedores: "Contactar proveedores",
  interpretar_respuesta_proveedor: "Interpretar respuesta",
  evaluar_cuadrillas: "Evaluar cuadrillas",
  redistribuir_carga: "Redistribuir carga",
  confirmar_propuesta: "Confirmar propuesta",
  notificar_usuarios: "Notificar usuarios",
};

function toolOf(event: AuditEvent): HistoryEntry["tool"] {
  if (!event.action.startsWith(TOOL_PREFIX)) return undefined;
  const code = event.action.slice(TOOL_PREFIX.length);
  const label = TOOL_LABELS[code] ?? code.replaceAll("_", " ");
  const blocked =
    event.eventId.includes("-bloqueada") ||
    event.eventId.includes("-linea_invalida") ||
    /bloquead|en pausa|requiere aprobaci|sin permiso/i.test(`${event.summary} ${event.reason ?? ""}`);
  return { code, label, blocked };
}

function detailOf(reason: string | null): string | undefined {
  if (!reason) return undefined;
  const trimmed = reason.trim();
  if (!trimmed || trimmed.startsWith("{")) return undefined;
  return `Motivo: ${trimmed}`;
}

export function actorName(log: AuditLogView, event: AuditEvent) {
  if (event.role === "agent") return AGENT_NAME;
  return log.actors.find((actor) => actor.actorId === event.actorId)?.personaName ?? event.actorId;
}

export function toHistoryEntries(log: AuditLogView): HistoryEntry[] {
  const corrected = new Set(
    log.events.filter((event) => event.action === "corregir" && event.proposalId).map((event) => event.proposalId),
  );

  return log.events.map((event) => ({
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
}

export function lastPauseChange(log: AuditLogView) {
  const event = log.events.findLast((item) => pauseActions.has(item.action));
  if (!event) return null;
  return { by: actorName(log, event), at: timeOf(event.occurredAt) };
}

export function agentStateLabel(paused: boolean) {
  return paused ? "agente en pausa" : "agente activo";
}
