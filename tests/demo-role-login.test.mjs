// Ensayo controlado de add-demo-role-login 2.2. Sin modelo remoto ni escritura del plan.
import assert from "node:assert/strict";
import test from "node:test";
import { validarCompromiso } from "../packages/agent/src/validar.ts";
import {
  decisionSequenceSchema,
  deliveryCommitmentSchema,
} from "../packages/app-web/src/lib/contracts/v1.1.schemas.ts";
import secuencia from "../packages/db/src/contracts/mocks/caso-cero-ptab/05-decision.json" with { type: "json" };

test("Simulación S3: la respuesta nueva queda atribuida a Rosa, fuera del panel", () => {
  const mensaje = {
    eventId: "EV-SIM-37",
    messageId: "MSG-SIM-37",
    original: "Van 37 planchas el miércoles 23 y las otras 83 el martes 29.",
    receivedAt: "2026-12-20T08:10:00-03:00",
  };
  const contexto = {
    workId: "OBRA-CASO-CERO", revision: 1, lineId: "OC-1043-L1",
    materialId: "MAT-PLANCHA-YC", supplierId: "ACT-PROV",
    unit: "plancha", openBalance: 120, today: "2026-12-20",
  };
  // Solo se simula la extracción. S3 valida cantidades y fechas contra el texto.
  const extraccion = {
    tramos: [
      { quantity: 37, unit: "planchas", date: "2026-12-23", time: null, tentative: false },
      { quantity: 83, unit: "planchas", date: "2026-12-29", time: null, tentative: false },
    ],
    instruccionesAjenas: [],
  };
  const resultado = validarCompromiso(mensaje, contexto, extraccion);
  const compromiso = deliveryCommitmentSchema.parse(resultado.compromiso);
  assert.equal(compromiso.status, "confirmado");
  assert.equal(compromiso.original, mensaje.original);
  assert.equal(compromiso.evidence.reportedBy, "ACT-PROV");
  assert.deepEqual(compromiso.tranches.map(t => t.quantity), [37, 83]);
});

test("Simulación del contrato S4: Luis confirma la misma revisión aprobada por Carla", () => {
  // Secuencia sintética. El esquema valida la forma, no aplica ni autoriza decisiones.
  const { decisions } = decisionSequenceSchema.parse(secuencia);
  const aprobacion = decisions.find(d => d.action === "aprobar");
  const conformidad = decisions.find(d => d.action === "confirmar_cuadrilla");
  assert.ok(aprobacion && conformidad);
  assert.equal(aprobacion.actorId, "ACT-TERRENO");
  assert.equal(aprobacion.role, "site_manager");
  assert.equal(aprobacion.resultingPlanVersion, 1);
  assert.equal(conformidad.actorId, "ACT-SUB-TB");
  assert.equal(conformidad.role, "subcontractor");
  assert.equal(conformidad.evidence.reportedBy, conformidad.actorId);
  assert.equal(conformidad.workId, aprobacion.workId);
  assert.equal(conformidad.proposalId, aprobacion.proposalId);
  assert.equal(conformidad.revision, aprobacion.revision);
  assert.ok(conformidad.occurredAt > aprobacion.occurredAt);
  assert.equal(conformidad.resultingPlanVersion, 2);
});
