import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calcularCobertura } from "./cobertura.ts";
import type { WorksiteSnapshot } from "../../db/src/contracts/v1.1";

const snapshot = JSON.parse(readFileSync(new URL("../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json", import.meta.url), "utf8")) as WorksiteSnapshot;
const requerimiento = snapshot.requirements.find((r) => r.requirementId === "REQ-PTAB-PLANCHAS")!;
const asignaciones = snapshot.plan.filter((a) => a.requirementId === requerimiento.requirementId);
const stockLibre = snapshot.inventory.find((i) => i.materialId === requerimiento.materialId)!.onHand!;

test("proyecta los tres escenarios P-TAB sin modificar stock ni entradas", () => {
  const antes = JSON.stringify(snapshot);
  for (const [primero, segundo, fecha, faltante, cubiertoB1, cubiertoB2] of [
    [70, 50, "2026-12-22T00:00", 50, 5, 0],
    [80, 40, "2026-12-22T00:00", 40, 15, 0],
    [70, 50, "2026-12-18T13:00", 25, 5, 25],
  ] as const) {
    const resultado = calcularCobertura({ asignaciones, requerimiento, stockLibre, entregas: [
      { disponibleDesde: "2026-12-17T00:00", cantidad: primero },
      { disponibleDesde: fecha, cantidad: segundo },
    ] });
    assert.equal(resultado.faltanteTotal, faltante);
    assert.equal(resultado.bloques[2].coveredByProjection, cubiertoB1);
    assert.equal(resultado.bloques[3].coveredByProjection, cubiertoB2);
  }
  assert.equal(stockLibre, 0);
  assert.equal(JSON.stringify(snapshot), antes);
});

test("bloquea requerimiento de otra partida y dato desconocido", () => {
  assert.throws(() => calcularCobertura({ asignaciones, requerimiento: { ...requerimiento, workItemId: "OTRA" }, stockLibre, entregas: [] }), /incompatible/);
  assert.throws(() => calcularCobertura({ asignaciones, requerimiento, stockLibre: NaN, entregas: [] }), /desconocido/);
});

test("muestra déficit conjunto de 20 sin atribuir los 30 disponibles a una cuadrilla", () => {
  const simultaneas = [
    { ...asignaciones[0], plannedQuantity: 25 },
    { ...asignaciones[1], plannedQuantity: 25, date: asignaciones[0].date, startTime: asignaciones[0].startTime },
  ];
  const resultado = calcularCobertura({ asignaciones: simultaneas, requerimiento, stockLibre: 30, entregas: [] });
  assert.equal(resultado.faltanteTotal, 20);
  assert.deepEqual(resultado.bloques, []);
  assert.deepEqual(resultado.demandasSimultaneas, [{
    requirementId: requerimiento.requirementId, materialId: requerimiento.materialId,
    unit: requerimiento.unit, date: simultaneas[0].date, startTime: simultaneas[0].startTime,
    assignmentIds: simultaneas.map((item) => item.assignmentId),
    requiredQuantity: 50, availableQuantity: 30, shortageQuantity: 20,
    allocationStatus: "pendiente_terreno",
  }]);
});

test("distribuye stock libre en orden sin duplicarlo ni sumarlo a las promesas", () => {
  const resultado = calcularCobertura({ asignaciones: [...asignaciones].reverse(), requerimiento, stockLibre: 70, entregas: [] });
  assert.deepEqual(resultado.bloques.map((b) => b.coveredByStock), [35, 30, 5, 0]);
  assert.equal(resultado.faltanteTotal, 50);
});

test("acepta colecciones congeladas y no depende del orden de los tramos", () => {
  const bloques = Object.freeze([...asignaciones].reverse());
  const entregas = Object.freeze([
    Object.freeze({ disponibleDesde: "2026-12-22T00:00", cantidad: 50 }),
    Object.freeze({ disponibleDesde: "2026-12-17T00:00", cantidad: 70 }),
  ]);
  const resultado = calcularCobertura({ asignaciones: bloques, requerimiento, stockLibre, entregas });
  assert.equal(resultado.faltanteTotal, 50);
  assert.deepEqual(resultado.bloques.map((bloque) => bloque.assignmentId), ["TB1", "TB2", "TB3", "TB4"]);
});

test("variante inédita: dos bloques horarios consumen stock y tramo desde su hora efectiva", () => {
  const nuevosBloques = [
    { ...asignaciones[0], assignmentId: "TB-NUEVO-1", plannedQuantity: 17, startTime: "08:30", endTime: "11:30" },
    { ...asignaciones[1], assignmentId: "TB-NUEVO-2", plannedQuantity: 13, startTime: "14:15", endTime: "16:45" },
  ];
  const resultado = calcularCobertura({
    asignaciones: nuevosBloques,
    requerimiento,
    stockLibre: 10,
    entregas: [{ disponibleDesde: `${nuevosBloques[1].date}T14:15`, cantidad: 20 }],
  });

  assert.deepEqual(resultado.bloques.map(({ assignmentId, coveredByStock, coveredByProjection, shortageQuantity }) =>
    [assignmentId, coveredByStock, coveredByProjection, shortageQuantity]), [
    ["TB-NUEVO-1", 10, 0, 7],
    ["TB-NUEVO-2", 0, 13, 0],
  ]);
  assert.equal(resultado.faltanteTotal, 7);
});
