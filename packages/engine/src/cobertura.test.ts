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

test("bloquea requerimiento de otra partida y demanda simultánea sin prioridad", () => {
  assert.throws(() => calcularCobertura({ asignaciones, requerimiento: { ...requerimiento, workItemId: "OTRA" }, stockLibre, entregas: [] }), /incompatible/);
  const simultaneas = [asignaciones[0], { ...asignaciones[1], date: asignaciones[0].date, startTime: asignaciones[0].startTime }];
  assert.throws(() => calcularCobertura({ asignaciones: simultaneas, requerimiento, stockLibre: 30, entregas: [] }), /simultánea/);
  assert.throws(() => calcularCobertura({ asignaciones, requerimiento, stockLibre: NaN, entregas: [] }), /desconocido/);
});

test("distribuye stock libre en orden sin duplicarlo ni sumarlo a las promesas", () => {
  const resultado = calcularCobertura({ asignaciones: [...asignaciones].reverse(), requerimiento, stockLibre: 70, entregas: [] });
  assert.deepEqual(resultado.bloques.map((b) => b.coveredByStock), [35, 30, 5, 0]);
  assert.equal(resultado.faltanteTotal, 50);
});
