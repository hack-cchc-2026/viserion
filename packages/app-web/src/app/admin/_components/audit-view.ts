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
    detail: event.reason ? `Motivo: ${event.reason}` : undefined,
    planVersion: event.resultingPlanVersion,
    superseded: event.category === "propuesta" && corrected.has(event.proposalId),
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
