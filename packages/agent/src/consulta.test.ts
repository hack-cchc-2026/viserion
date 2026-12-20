// Pruebas de la consulta anticipada con la obra del caso cero (mock 01 de S0, tarea 1.2).
// Escenarios «Revisión repetida» y «Responsable incierto» de supply-confirmation; RN9, RN11 y RN18.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { WorksiteSnapshot } from "@reagenda/db/contracts";
import { ErrorConsulta, claveConsulta, prepararConsulta } from "./consulta.ts";
// Mock de S0: se lee por ruta porque @reagenda/db solo exporta ./contracts.
import obraCargada from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };

const base = obraCargada as WorksiteSnapshot;

// Copia profunda para modificar la obra sin tocar el mock.
function obra(cambios: (o: WorksiteSnapshot) => void = () => {}): WorksiteSnapshot {
  const o = structuredClone(base);
  cambios(o);
  return o;
}

const sinEnvios = new Set<string>();

test("HU-5: una consulta a Rosa con línea, material, cantidad y fecha requerida", () => {
  const d = prepararConsulta({ obra: obra(), lineId: "OC-1043-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: false });
  assert.equal(d.accion, "enviar");
  if (d.accion !== "enviar") return;
  assert.deepEqual(
    {
      lineId: d.consulta.lineId,
      orderId: d.consulta.orderId,
      materialId: d.consulta.materialId,
      quantity: d.consulta.quantity,
      unit: d.consulta.unit,
      requiredDate: d.consulta.requiredDate,
      requiredTime: d.consulta.requiredTime,
      supplierId: d.consulta.supplierId,
      workItemId: d.consulta.workItemId,
    },
    {
      lineId: "OC-1043-L1",
      orderId: "OC-1043",
      materialId: "MAT-PLANCHA-YC",
      quantity: 120,
      unit: "plancha",
      requiredDate: "2026-12-24",
      requiredTime: "08:00",
      supplierId: "ACT-PROV",
      workItemId: "P-TAB",
    },
  );
  assert.equal(d.mensaje.toActorId, "ACT-PROV");
  assert.match(d.mensaje.texto, /^Hola Rosa, de la OC-1043 \(línea OC-1043-L1\)/);
  assert.match(d.mensaje.texto, /despacho de 120 planchas de yeso-cartón\./);
  assert.doesNotMatch(d.mensaje.texto, /planchas de planchas/);
  assert.match(d.mensaje.texto, /jueves 24 de diciembre a las 08:00/);
});

test("el evento del registro nombra la partida y usa la categoría «consulta» (RN1)", () => {
  const d = prepararConsulta({ obra: obra(), lineId: "OC-1043-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: false });
  assert.equal(d.accion, "enviar");
  if (d.accion !== "enviar") return;
  assert.equal(d.evento.category, "consulta");
  assert.equal(d.evento.workItemId, "P-TAB");
  assert.equal(d.evento.role, "agent");
  assert.equal(d.evento.revision, 1);
  assert.equal(d.evento.occurredAt, "2026-12-20T08:00:00-03:00");
  assert.equal(d.evento.resultingPlanVersion, 1);
});

test("revisión repetida: la segunda revisión de la misma línea y revisión no repite la consulta (RN9)", () => {
  const o = obra();
  const primera = prepararConsulta({ obra: o, lineId: "OC-1043-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: false });
  assert.equal(primera.accion, "enviar");
  const enviadas = new Set([primera.accion === "enviar" ? primera.consulta.clave : ""]);
  const segunda = prepararConsulta({ obra: o, lineId: "OC-1043-L1", clavesEnviadas: enviadas, compromisoConfirmado: false });
  assert.deepEqual(segunda, { accion: "omitir", clave: claveConsulta("OBRA-CASO-CERO", "OC-1043-L1", 1), motivo: "duplicada" });
});

test("una revisión nueva de la obra sí permite una nueva consulta", () => {
  const enviadas = new Set([claveConsulta("OBRA-CASO-CERO", "OC-1043-L1", 1)]);
  const d = prepararConsulta({ obra: obra((o) => (o.revision = 2)), lineId: "OC-1043-L1", clavesEnviadas: enviadas, compromisoConfirmado: false });
  assert.equal(d.accion, "enviar");
});

test("con compromiso confirmado no se vuelve a preguntar", () => {
  const d = prepararConsulta({ obra: obra(), lineId: "OC-1043-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: true });
  assert.equal(d.accion, "omitir");
  assert.equal(d.accion === "omitir" && d.motivo, "compromiso_confirmado");
});

test("una línea ya recibida completa no genera consulta", () => {
  const d = prepararConsulta({ obra: obra(), lineId: "OC-1038-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: false });
  assert.equal(d.accion, "omitir");
  assert.equal(d.accion === "omitir" && d.motivo, "sin_saldo_pendiente");
});

test("la cantidad consultada es el saldo pendiente, no lo comprado", () => {
  const o = obra((x) => {
    x.purchaseOrderLines.find((l) => l.lineId === "OC-1043-L1")!.received = 40;
  });
  const d = prepararConsulta({ obra: o, lineId: "OC-1043-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: false });
  assert.equal(d.accion === "enviar" && d.consulta.quantity, 80);
});

test("en pausa no se envía la consulta y queda registrado el bloqueo (RN18)", () => {
  const d = prepararConsulta({
    obra: obra((o) => (o.control.agentPaused = true)),
    lineId: "OC-1043-L1",
    clavesEnviadas: sinEnvios,
    compromisoConfirmado: false,
  });
  assert.equal(d.accion, "bloqueada");
  assert.equal("mensaje" in d, false);
  assert.equal(d.accion === "bloqueada" && d.evento.action, "consulta_bloqueada");
});

test("responsable incierto: sin proveedor se pregunta adentro, sin contactar a terceros (RN11)", () => {
  const o = obra((x) => {
    x.purchaseOrderLines.find((l) => l.lineId === "OC-1043-L1")!.supplierId = null;
  });
  const d = prepararConsulta({ obra: o, lineId: "OC-1043-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: false });
  assert.equal(d.accion, "aclarar_interno");
  if (d.accion !== "aclarar_interno") return;
  assert.equal(d.mensaje.toActorId, "ACT-TERRENO");
  const internos = new Set(o.actors.filter((a) => a.organization === "Constructora Viserion").map((a) => a.actorId));
  assert.ok(internos.has(d.mensaje.toActorId), "la aclaración debe quedar dentro de la constructora");
  assert.doesNotMatch(d.mensaje.texto, /faltante/i);
});

test("responsable incierto: un proveedor que no está en el directorio tampoco se contacta", () => {
  const o = obra((x) => {
    x.purchaseOrderLines.find((l) => l.lineId === "OC-1043-L1")!.supplierId = "ACT-DESCONOCIDO";
  });
  const d = prepararConsulta({ obra: o, lineId: "OC-1043-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: false });
  assert.equal(d.accion, "aclarar_interno");
});

test("una línea de otra obra o inexistente es un error, no una consulta", () => {
  assert.throws(
    () => prepararConsulta({ obra: obra(), lineId: "OC-9999-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: false }),
    ErrorConsulta,
  );
});

test("función pura: no modifica la obra recibida", () => {
  const o = obra();
  const copia = structuredClone(o);
  prepararConsulta({ obra: o, lineId: "OC-1043-L1", clavesEnviadas: sinEnvios, compromisoConfirmado: false });
  assert.deepEqual(o, copia);
});
