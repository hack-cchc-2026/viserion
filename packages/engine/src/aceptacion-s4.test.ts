// Aceptación de Oscar para la lógica de S4 (plan 3.2 y 3.3; tareas 3.x de coordinate-material-shortage).
// Recorre el guion del caso cero contra el spec decision-center y agrega los casos que conectan con S3.
// Usa las funciones públicas del motor y los mocks de S0.
//
// RESULTADO (Oscar, 2026-12-19): ACEPTADA CON OBSERVACIONES. El guion del caso cero cumple.
// OBS-OSCAR-1 se verifica con SQLite en packages/db/src/s4/persist-conformity.test.mjs.
// OBS-OSCAR-2 y OBS-OSCAR-3 se verifican al final de este archivo.
//
// Nota para la integración con S1: tras cada corrección de terreno o cambio del compromiso de
// S3, el orquestador debe pedir a S1 una evaluación de la revisión nueva; estas pruebas la
// simulan con recalculoS1().
import assert from "node:assert/strict";
import test from "node:test";
import type { AlternativeProposal, DecisionRecord, ReadinessEvaluation, WorkAssignment, WorksiteSnapshot } from "@reagenda/db/contracts";
import baseline from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import shortages from "../../db/src/contracts/mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import { respondToConformity } from "./conformity.ts";
import { proposeAlternative, reviewProposal } from "./proposal-review.ts";

const evaluacionInicial = shortages as ReadinessEvaluation;
const carla = { actorId: "ACT-TERRENO", workId: evaluacionInicial.workId };
const luis = { actorId: "ACT-SUB-TB", workId: evaluacionInicial.workId };
const rosa = { actorId: "ACT-PROV", workId: evaluacionInicial.workId };

// S1 recalcula sobre la revisión nueva. Mientras no exista su motor, se simula con el mismo
// faltante o, si el compromiso de Rosa cubre todo, sin faltante.
function recalculoS1(revision: number, conFaltante = true): ReadinessEvaluation {
  const e = structuredClone(evaluacionInicial);
  e.revision = revision;
  e.evidence = { ...e.evidence, revision };
  if (!conFaltante) {
    e.shortages = e.shortages.map((s) => ({ ...s, coveredByProjection: s.requiredQuantity, shortageQuantity: 0 }));
    e.totalShortageQuantity = 0;
    e.readiness = "lista" as ReadinessEvaluation["readiness"];
  }
  return e;
}

function obraInicial(): WorksiteSnapshot {
  const o = structuredClone(baseline) as WorksiteSnapshot;
  o.revision = evaluacionInicial.revision;
  return o;
}

const cmd = (eventId: string, minuto: number, reason: string) => ({ eventId, occurredAt: `2026-12-20T08:${String(minuto).padStart(2, "0")}:00-03:00`, reason });

function hastaCorreccion() {
  const obra = obraInicial();
  const propuesta = proposeAlternative(obra, evaluacionInicial, "PROP-PTAB-01");
  assert.ok(propuesta, "debe haber propuesta inicial");
  assert.equal(propuesta.recommendedFrontId, "F-P4");
  const r = reviewProposal(obra, evaluacionInicial, propuesta, carla, { action: "corregir", frontId: "F-P4", ...cmd("DEC-01", 20, "Los eléctricos siguen en el piso 4.") });
  assert.ok(r.ok && r.replacement);
  return { obra: r.snapshot, propuesta: r.replacement, original: r.proposal, evaluacion: recalculoS1(r.snapshot.revision) };
}

function hastaAprobacion() {
  const c = hastaCorreccion();
  const r = reviewProposal(c.obra, c.evaluacion, c.propuesta, carla, { action: "aprobar", ...cmd("DEC-02", 22, "Apruebo el piso 6.") });
  assert.ok(r.ok, !r.ok ? r.reason : "");
  return { ...c, propuesta: r.proposal, aprobacion: r.decision, solicitud: r.conformityRequest };
}

const totalReservado = (o: WorksiteSnapshot, material: string) =>
  o.inventory.find((i) => i.materialId === material)!.reserved.reduce((t, x) => t + x.quantity, 0);

test("guion completo: corrección, piso 6, aprobación en espera y versión 2 solo con Luis", () => {
  const c = hastaCorreccion();
  assert.equal(c.original.status, "invalidada");
  assert.equal(c.propuesta.recommendedFrontId, "F-P6");
  assert.equal(c.obra.fronts.find((f) => f.frontId === "F-P4")!.released, false);

  const a = hastaAprobacion();
  assert.equal(a.propuesta.status, "espera_conformidad");
  assert.equal(a.obra.planVersion, 1, "aprobar no cambia el plan");
  assert.equal(totalReservado(a.obra, "MAT-PERFIL-MET"), 0, "aprobar no reserva");
  assert.equal(a.solicitud?.actorId, "ACT-SUB-TB");

  const r = respondToConformity(a.obra, a.evaluacion, a.propuesta, a.aprobacion, luis, { action: "confirmar_cuadrilla", ...cmd("DEC-03", 25, "Confirmo la cuadrilla TB.") });
  assert.ok(r.ok && r.outcome === "aplicada");
  assert.equal(r.snapshot.planVersion, 2);
  for (const id of ["TB3", "TB4"]) {
    const b: WorkAssignment = r.snapshot.plan.find((p) => p.assignmentId === id)!;
    assert.equal(b.frontId, "F-P6");
    assert.equal(b.requirementId, "REQ-PTAB-PERFILES");
  }
  assert.deepEqual(r.snapshot.plan.filter((p) => ["TB1", "TB2"].includes(p.assignmentId)), a.obra.plan.filter((p) => ["TB1", "TB2"].includes(p.assignmentId)), "TB1 y TB2 no cambian");
  assert.equal(totalReservado(r.snapshot, "MAT-PERFIL-MET"), 200);
  assert.equal(r.snapshot.inventory.find((i) => i.materialId === "MAT-PERFIL-MET")!.onHand, 380, "el stock físico no cambia");

  const otra = respondToConformity(r.snapshot, recalculoS1(r.snapshot.revision), r.proposal, a.aprobacion, luis, { action: "confirmar_cuadrilla", ...cmd("DEC-04", 26, "Confirmo de nuevo.") });
  assert.deepEqual(otra, { ok: true, outcome: "ya_aplicada" }, "la segunda confirmación no crea otra versión");
});

test("vínculo con S3: si Rosa confirma todo después de la propuesta, aprobar queda bloqueado", () => {
  const obra = obraInicial();
  const propuesta = proposeAlternative(obra, evaluacionInicial, "PROP-PTAB-01")!;
  // El compromiso vigente cambia (Rosa: «las 120 llegan el miércoles 23»): S0 sube la revisión y S1 recalcula.
  const obraNueva = { ...obra, revision: obra.revision + 1 };
  const r = reviewProposal(obraNueva, recalculoS1(obraNueva.revision, false), propuesta, carla, { action: "aprobar", ...cmd("DEC-02", 22, "Apruebo.") });
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.status, 409);
});

test("vínculo con S3: aunque la revisión no suba, sin faltante la aprobación no se acepta", () => {
  const obra = obraInicial();
  const propuesta = proposeAlternative(obra, evaluacionInicial, "PROP-PTAB-01")!;
  const r = reviewProposal(obra, recalculoS1(obra.revision, false), propuesta, carla, { action: "aprobar", ...cmd("DEC-02", 22, "Apruebo.") });
  assert.equal(!r.ok && r.status, 409);
});

test("tras corregir, aprobar con la evaluación anterior de S1 se rechaza: exige recálculo", () => {
  const c = hastaCorreccion();
  const r = reviewProposal(c.obra, evaluacionInicial, c.propuesta, carla, { action: "aprobar", ...cmd("DEC-02", 22, "Apruebo.") });
  assert.equal(!r.ok && r.status, 409);
});

test("rol incorrecto: Rosa no puede aprobar, corregir ni rechazar, y Carla no confirma por Luis", () => {
  const obra = obraInicial();
  const propuesta = proposeAlternative(obra, evaluacionInicial, "PROP-PTAB-01")!;
  const antes = structuredClone({ obra, propuesta });
  for (const c of [
    { action: "aprobar" as const, ...cmd("X1", 21, "a") },
    { action: "rechazar" as const, ...cmd("X2", 21, "b") },
    { action: "corregir" as const, frontId: "F-P4", ...cmd("X3", 21, "c") },
  ]) {
    const r = reviewProposal(obra, evaluacionInicial, propuesta, rosa, c);
    assert.equal(!r.ok && r.status, 403, c.action);
  }
  assert.deepEqual({ obra, propuesta }, antes, "se conserva el estado");

  const a = hastaAprobacion();
  const r = respondToConformity(a.obra, a.evaluacion, a.propuesta, a.aprobacion, carla, { action: "confirmar_cuadrilla", ...cmd("X4", 25, "Confirmo yo.") });
  assert.equal(!r.ok && r.status, 403);
  const p = respondToConformity(a.obra, a.evaluacion, a.propuesta, a.aprobacion, rosa, { action: "confirmar_cuadrilla", ...cmd("X5", 25, "Confirmo.") });
  assert.equal(!p.ok && p.status, 403);
});

test("negativa: conserva la versión 1 sin reservas, avisa a Carla una sola vez y no admite confirmar después", () => {
  const a = hastaAprobacion();
  const r = respondToConformity(a.obra, a.evaluacion, a.propuesta, a.aprobacion, luis, { action: "declinar_cuadrilla", ...cmd("DEC-03", 25, "La cuadrilla no está disponible.") });
  assert.ok(r.ok && r.outcome === "declinada");
  assert.equal(r.noticeTo, "ACT-TERRENO");
  assert.equal(r.snapshot.planVersion, 1);
  assert.equal(totalReservado(r.snapshot, "MAT-PERFIL-MET"), 0);
  const deNuevo = respondToConformity(r.snapshot, a.evaluacion, r.proposal, a.aprobacion, luis, { action: "declinar_cuadrilla", ...cmd("DEC-04", 26, "Repito.") });
  assert.equal(!deNuevo.ok && deNuevo.status, 409, "una negativa repetida no genera otro aviso");
  const tarde = respondToConformity(r.snapshot, a.evaluacion, r.proposal, a.aprobacion, luis, { action: "confirmar_cuadrilla", ...cmd("DEC-05", 27, "Ahora sí.") });
  assert.equal(!tarde.ok && tarde.status, 409);
});

test("pausa: una confirmación de Luis en pausa no cambia plan ni reservas", () => {
  const a = hastaAprobacion();
  const pausada = { ...a.obra, control: { ...a.obra.control, agentPaused: true } };
  const r = respondToConformity(pausada, a.evaluacion, a.propuesta, a.aprobacion, luis, { action: "confirmar_cuadrilla", ...cmd("DEC-03", 25, "Confirmo.") });
  assert.equal(!r.ok && r.status, 409);
});

test("funciones puras: ninguna modifica la obra, la evaluación ni la propuesta recibidas", () => {
  const a = hastaAprobacion();
  const copia = structuredClone({ obra: a.obra, evaluacion: a.evaluacion, propuesta: a.propuesta, aprobacion: a.aprobacion });
  respondToConformity(a.obra, a.evaluacion, a.propuesta, a.aprobacion, luis, { action: "confirmar_cuadrilla", ...cmd("DEC-03", 25, "Confirmo.") });
  reviewProposal(a.obra, a.evaluacion, a.propuesta as AlternativeProposal, carla, { action: "rechazar", ...cmd("DEC-09", 25, "No.") });
  assert.deepEqual({ obra: a.obra, evaluacion: a.evaluacion, propuesta: a.propuesta, aprobacion: a.aprobacion as DecisionRecord }, copia);
});

test("OBS-OSCAR-2: con empate, terreno debe elegir y la confirmación conserva su elección", () => {
  const obra = obraInicial();
  obra.candidateActivities = obra.candidateActivities.map((c) => ({ ...c, plannedQuantity: 90 }));
  const propuesta = proposeAlternative(obra, evaluacionInicial, "PROP-EMPATE")!;
  assert.equal(propuesta.recommendedFrontId, null);
  const command = { action: "aprobar" as const, ...cmd("DEC-02", 22, "Elijo el piso 6.") };
  const sinEleccion = reviewProposal(obra, evaluacionInicial, propuesta, carla, command);
  assert.ok(!sinEleccion.ok);
  assert.equal(sinEleccion.status, 422);
  assert.match(sinEleccion.reason, /elegir/i);
  const invalida = reviewProposal(obra, evaluacionInicial, propuesta, carla, { ...command, frontId: "F-P99" });
  assert.ok(!invalida.ok && invalida.status === 422);
  const aprobada = reviewProposal(obra, evaluacionInicial, propuesta, carla, { ...command, frontId: "F-P6" });
  assert.ok(aprobada.ok);
  assert.equal(aprobada.proposal.recommendedFrontId, "F-P6");
  assert.equal(aprobada.snapshot.planVersion, 1);
  const r = respondToConformity(obra, evaluacionInicial, aprobada.proposal, aprobada.decision, luis, {
    action: "confirmar_cuadrilla", ...cmd("DEC-03", 25, "Confirmo."),
  });
  assert.ok(r.ok && r.outcome === "aplicada");
  assert.equal(r.snapshot.plan.find((b) => b.assignmentId === "TB3")?.frontId, "F-P6");
});

test("OBS-OSCAR-3: una confirmación repetida en pausa queda bloqueada", () => {
  const a = hastaAprobacion();
  const r = respondToConformity(a.obra, a.evaluacion, a.propuesta, a.aprobacion, luis, { action: "confirmar_cuadrilla", ...cmd("DEC-03", 25, "Confirmo.") });
  assert.ok(r.ok && r.outcome === "aplicada");
  const pausada = { ...r.snapshot, control: { ...r.snapshot.control, agentPaused: true } };
  const repetida = respondToConformity(pausada, recalculoS1(r.snapshot.revision), r.proposal, a.aprobacion, luis, { action: "confirmar_cuadrilla", ...cmd("DEC-04", 30, "Confirmo de nuevo.") });
  assert.equal(!repetida.ok && repetida.status, 409);
  assert.ok(!repetida.ok);
  assert.match(repetida.reason, /pausa/);
});
