import type { AgentState, Briefing, BriefingDecision } from "@/lib/contracts/briefing.schemas";
// Ruta relativa: las pruebas corren en Node sin el alias @/.
import { capitalize, shortDay, timeOf } from "../../../../lib/format/dates";
import type { MascotMood } from "./AgentMascot";

// present-site-manager-briefing 4.1: traduce el informe a lo que muestra la vista Leadway.

export type BriefingPhase = "revisando" | "falla" | AgentState;

/** Fase visible: la revisión en vivo (propia u otra pestaña) manda sobre el informe guardado. */
export function phaseOf(briefing: Briefing, live: { running: boolean; error: string | null }): BriefingPhase {
  if (live.running || briefing.status === "revisando") return "revisando";
  if (live.error) return "falla";
  return briefing.agentState;
}

const MOOD: Record<BriefingPhase, MascotMood> = {
  revisando: "trabaja",
  falla: "falla",
  incompleta: "falla",
  espera_decision: "espera",
  esperando_otros: "listo",
  al_dia: "listo",
  pausado: "pausa",
};

const LABEL: Record<BriefingPhase, string> = {
  revisando: "trabajando solo",
  falla: "revisión incompleta",
  incompleta: "revisión incompleta",
  espera_decision: "espera tu decisión",
  esperando_otros: "esperando a otros",
  al_dia: "al día",
  pausado: "en pausa",
};

export const moodOf = (phase: BriefingPhase) => MOOD[phase];
export const badgeOf = (phase: BriefingPhase) => `Agente · ${LABEL[phase]}`;

/** «Mié 23 y jue 24 · 08:00–17:00», o cada horario si cambia entre bloques. */
export function whenOf(decision: BriefingDecision): string {
  const days = [...new Set(decision.blocks.map((block) => block.date))].map(shortDay);
  const hours = [...new Set(decision.blocks.map((block) => `${block.startTime}–${block.endTime}`))];
  const dayText = days.length > 1 ? `${days.slice(0, -1).join(", ")} y ${days.at(-1)}` : (days[0] ?? "");
  return [capitalize(dayText), hours.join(", ")].filter(Boolean).join(" · ");
}

const ORIGIN: Record<NonNullable<Briefing["origin"]>, string> = {
  daily: "en la revisión diaria",
  entry: "al entrar",
  manual: "a pedido",
};

/** «Revisé al entrar · 08:12». */
export function reviewedOf(briefing: Briefing): string | null {
  if (!briefing.reviewedAt) return null;
  const origin = briefing.origin ? ` ${ORIGIN[briefing.origin]}` : "";
  return `Revisé${origin} · ${timeOf(briefing.reviewedAt)}`;
}

export function partidasPeekOf(briefing: Briefing): string {
  if (briefing.shortageCount > 0) return `Ver partidas · ${briefing.shortageCount} con faltante`;
  if (briefing.atRiskCount > 0) return `Ver partidas · ${briefing.atRiskCount} en riesgo`;
  return "Ver partidas";
}

/** Revisión al entrar: solo si falta la de la revisión actual y el cargo puede pedirla (la pausa llega como `pausado`). */
export const shouldReviewOnEntry = (briefing: Briefing) => briefing.status === "falta_revisar" && briefing.canReview;

/** Consulta cada 3 s mientras alguien revisa o se espera a otros; si no, cada 10 s. */
export const pollIntervalOf = (briefing: Briefing | undefined) =>
  briefing && (briefing.status === "revisando" || briefing.waiting.length > 0) ? 3_000 : 10_000;

/** Marca de Partidas: hay una versión vista antes en este navegador y la actual es otra. */
export const partidasChanged = (version: string | null, seen: string | null, viewing: boolean) =>
  !viewing && version !== null && seen !== null && seen !== version;
