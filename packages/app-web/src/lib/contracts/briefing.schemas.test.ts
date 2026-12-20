import assert from "node:assert/strict";
import { test } from "node:test";
import { briefingSchema, reviewStepSchema } from "./briefing.schemas";

const valid = {
  workId: "OBRA-CASO-CERO",
  status: "listo",
  agentState: "espera_decision",
  revision: 3,
  planVersion: 1,
  reviewedAt: "2026-12-14T08:09:00-03:00",
  origin: "entry",
  say: "Faltan 50 planchas para el miércoles 17.",
  detail: "¿Muevo la cuadrilla al piso 4?",
  decision: {
    proposalId: "PROP-P-TAB-R2",
    workItemName: "Tabiques pisos 5 y 6",
    fromFront: "Piso 5",
    toFront: "Piso 4",
    toFrontId: "F-P4",
    blocks: [{ date: "2026-12-17", startTime: "08:00", endTime: "17:00" }],
    canAct: true,
  },
  waiting: [],
  done: [{ id: "EVT-1", kind: "consulta", text: "Consulté al proveedor", detail: "por WhatsApp", delivery: "enviado", occurredAt: "2026-12-14T08:00:00-03:00" }],
  toolsUsed: ["compras", "proveedores"],
  shortageCount: 2,
  atRiskCount: 1,
  workItemsVersion: "7c02a858",
  canReview: true,
};

test("el contrato del informe acepta un informe válido", () => {
  assert.equal(briefingSchema.safeParse(valid).success, true);
  assert.equal(briefingSchema.safeParse({ ...valid, decision: null, origin: null, reviewedAt: null }).success, true);
});

test("el contrato del informe rechaza estados, grupos y hechos inválidos", () => {
  assert.equal(briefingSchema.safeParse({ ...valid, status: "terminado" }).success, false);
  assert.equal(briefingSchema.safeParse({ ...valid, toolsUsed: ["rosa"] }).success, false);
  assert.equal(briefingSchema.safeParse({ ...valid, done: [{ ...valid.done[0], id: "" }] }).success, false);
  assert.equal(briefingSchema.safeParse({ ...valid, done: [{ ...valid.done[0], delivery: "quizas" }] }).success, false);
  const sinPermiso: Partial<typeof valid> = { ...valid };
  delete sinPermiso.canReview;
  assert.equal(briefingSchema.safeParse(sinPermiso).success, false);
});

test("cada paso transmitido trae texto y grupo conocido o ninguno", () => {
  assert.equal(reviewStepSchema.safeParse({ step: "agente", text: "Veo si hay que consultar a alguien…", group: null }).success, true);
  assert.equal(reviewStepSchema.safeParse({ step: "x", text: "y", group: "rosa" }).success, false);
});
