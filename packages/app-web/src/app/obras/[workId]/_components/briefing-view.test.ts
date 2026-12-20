import assert from "node:assert/strict";
import { test } from "node:test";
import {
  badgeOf,
  moodOf,
  partidasChanged,
  partidasPeekOf,
  phaseOf,
  pollIntervalOf,
  reviewedOf,
  shouldReviewOnEntry,
  whenOf,
} from "./briefing-view";
import type { Briefing } from "@/lib/contracts/briefing.schemas";

const base: Briefing = {
  workId: "OBRA-CASO-CERO",
  status: "listo",
  agentState: "esperando_otros",
  revision: 3,
  planVersion: 1,
  reviewedAt: "2026-12-21T11:12:00.000Z",
  origin: "entry",
  say: "Todo avisado. Espero a los proveedores.",
  detail: "2 partidas con faltante y 1 en riesgo.",
  decision: null,
  waiting: [],
  done: [],
  toolsUsed: ["compras"],
  shortageCount: 2,
  atRiskCount: 1,
  workItemsVersion: "a1",
  canReview: true,
};

test("la revisión en vivo manda sobre el informe guardado y otra pestaña también cuenta", () => {
  assert.equal(phaseOf(base, { running: true, error: null }), "revisando");
  assert.equal(phaseOf({ ...base, status: "revisando" }, { running: false, error: null }), "revisando");
  assert.equal(phaseOf(base, { running: false, error: "x" }), "falla");
  assert.equal(phaseOf(base, { running: false, error: null }), "esperando_otros");
});

test("cada estado del agente tiene ánimo y etiqueta visibles", () => {
  assert.equal(moodOf("espera_decision"), "espera");
  assert.equal(moodOf("pausado"), "pausa");
  assert.equal(badgeOf("espera_decision"), "Agente · espera tu decisión");
  assert.equal(badgeOf("revisando"), "Agente · trabajando solo");
});

test("horario de la propuesta, hora de revisión y acceso a partidas", () => {
  const decision = {
    proposalId: "P",
    workItemName: "Tabiquería",
    fromFront: "Piso 3",
    toFront: "Piso 4",
    toFrontId: "F-P4",
    blocks: [
      { date: "2026-12-23", startTime: "08:00", endTime: "17:00" },
      { date: "2026-12-24", startTime: "08:00", endTime: "17:00" },
    ],
    canAct: true,
  };
  assert.equal(whenOf(decision), "Mié 23 y jue 24 · 08:00–17:00");
  assert.equal(reviewedOf(base), "Revisé al entrar · 08:12");
  assert.equal(reviewedOf({ ...base, reviewedAt: null }), null);
  assert.equal(partidasPeekOf(base), "Ver partidas · 2 con faltante");
  assert.equal(partidasPeekOf({ ...base, shortageCount: 0, atRiskCount: 0 }), "Ver partidas");
});

test("revisa al entrar solo si falta la revisión y el cargo puede; nunca en pausa ni si ya revisó", () => {
  assert.equal(shouldReviewOnEntry({ ...base, status: "falta_revisar" }), true);
  assert.equal(shouldReviewOnEntry({ ...base, status: "falta_revisar", canReview: false }), false);
  assert.equal(shouldReviewOnEntry({ ...base, status: "pausado" }), false);
  assert.equal(shouldReviewOnEntry({ ...base, status: "listo" }), false);
  assert.equal(shouldReviewOnEntry({ ...base, status: "revisando" }), false);
});

test("consulta cada 3 s mientras revisa o espera a otros, y cada 10 s si no", () => {
  assert.equal(pollIntervalOf({ ...base, status: "revisando", waiting: [] }), 3_000);
  assert.equal(pollIntervalOf({ ...base, waiting: [{ kind: "proveedor", text: "x" }] }), 3_000);
  assert.equal(pollIntervalOf({ ...base, waiting: [] }), 10_000);
  assert.equal(pollIntervalOf(undefined), 10_000);
});

test("la marca de Partidas aparece solo con un cambio desde lo visto y no mientras está abierta", () => {
  assert.equal(partidasChanged("v2", "v1", false), true);
  assert.equal(partidasChanged("v2", "v2", false), false);
  assert.equal(partidasChanged("v2", null, false), false);
  assert.equal(partidasChanged("v2", "v1", true), false);
  assert.equal(partidasChanged(null, "v1", false), false);
});
