// Paso de S3 a S1 y cadena completa sin red: respuesta de Rosa → intérprete (salida grabada) →
// compromiso vigente → entregas → cobertura de S1 (packages/engine, Seba) → faltante del mock 02.
import { test } from "node:test";
import assert from "node:assert/strict";
import type Anthropic from "@anthropic-ai/sdk";
import type { MaterialRequirement, ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import type { Compromiso, ContextoLinea } from "./compromiso.ts";
import { ErrorEntregas, entregasDelCompromiso } from "./entregas.ts";
import { interpretarRespuesta } from "./extraer.ts";
import { compromisoVigente, decidirLlegada } from "./vigencia.ts";
// Núcleo de S1 de Seba. Import solo de prueba: packages/agent no depende de engine en ejecución.
import { calcularCobertura } from "../../engine/src/cobertura.ts";
import obraCargada from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import faltanteEsperado from "../../db/src/contracts/mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import respuestaInterpretada from "../../db/src/contracts/mocks/caso-cero-ptab/03-respuesta-interpretada.json" with { type: "json" };

const obra = obraCargada as WorksiteSnapshot;
const esperado = faltanteEsperado as ReadinessEvaluation;
const rosa = respuestaInterpretada as Compromiso;
const requerimiento = obra.requirements.find((r) => r.requirementId === "REQ-PTAB-PLANCHAS") as MaterialRequirement;
const entrada = { requerimiento, control: obra.control };

function conTramos(id: string, tranches: Compromiso["tranches"], receivedAt = "2026-12-14T09:00:00-03:00"): Compromiso {
  const c = structuredClone(rosa);
  c.eventId = `EVT-${id}`;
  c.evidence.sourceRecordId = `MSG-${id}`;
  c.evidence.receivedAt = c.evidence.observedAt = receivedAt;
  c.tranches = tranches;
  return c;
}

function cobertura(vigente: Compromiso | null) {
  const stock = obra.inventory.find((i) => i.materialId === requerimiento.materialId)!;
  return calcularCobertura({
    asignaciones: obra.plan.filter((p) => p.requirementId === requerimiento.requirementId),
    requerimiento,
    stockLibre: (stock.onHand ?? 0) - stock.reserved.reduce((t, r) => t + r.quantity, 0),
    entregas: entregasDelCompromiso(vigente, entrada),
  });
}

test("RN21: sin hora cuenta desde la jornada siguiente; con hora, desde esa hora", () => {
  assert.deepEqual(entregasDelCompromiso(rosa, entrada), [
    { disponibleDesde: "2026-12-17T00:00", cantidad: 70 },
    { disponibleDesde: "2026-12-22T00:00", cantidad: 50 },
  ]);
  const conHora = conTramos("H", [{ quantity: 120, unit: "plancha", date: "2026-12-16", time: "10:00" }]);
  assert.deepEqual(entregasDelCompromiso(conHora, entrada), [{ disponibleDesde: "2026-12-16T10:00", cantidad: 120 }]);
});

test("una entrega sin hora del viernes cuenta desde el lunes (día hábil)", () => {
  const viernes = conTramos("V", [{ quantity: 50, unit: "plancha", date: "2026-12-18", time: null }]);
  assert.deepEqual(entregasDelCompromiso(viernes, entrada), [{ disponibleDesde: "2026-12-21T00:00", cantidad: 50 }]);
});

test("sin vigente no hay proyección y un compromiso por aclarar no se proyecta (RN10)", () => {
  assert.deepEqual(entregasDelCompromiso(null, entrada), []);
  const duda = { ...conTramos("D", []), status: "por_aclarar" as const, clarificationReason: "Duda." };
  assert.throws(() => entregasDelCompromiso(duda, entrada), ErrorEntregas);
});

test("otro material, otra unidad u otra obra se rechazan", () => {
  const perfiles = obra.requirements.find((r) => r.requirementId === "REQ-PTAB-PERFILES") as MaterialRequirement;
  assert.throws(() => entregasDelCompromiso(rosa, { requerimiento: perfiles, control: obra.control }), /MAT-PLANCHA-YC/);
  const enCajas = conTramos("U", [{ quantity: 10, unit: "caja", date: "2026-12-16", time: null }]);
  assert.throws(() => entregasDelCompromiso(enCajas, entrada), /caja/);
  assert.throws(() => entregasDelCompromiso({ ...rosa, workId: "OTRA" }, entrada), /otra obra/);
});

test("cadena con S1: el compromiso de Rosa da exactamente el faltante del mock 02", () => {
  const r = cobertura(rosa);
  assert.equal(r.faltanteTotal, esperado.totalShortageQuantity);
  const resumen = (b: { assignmentId: string; coveredByStock: number; coveredByProjection: number; shortageQuantity: number }) =>
    ({ id: b.assignmentId, stock: b.coveredByStock, promesa: b.coveredByProjection, falta: b.shortageQuantity });
  assert.deepEqual(r.bloques.map(resumen), esperado.shortages.map(resumen));
});

test("cadena con S1: si Rosa corrige a 120 el miércoles a las 10, no queda faltante", () => {
  const corrige = conTramos("C", [{ quantity: 120, unit: "plancha", date: "2026-12-16", time: "10:00" }]);
  const vigente = compromisoVigente([rosa, corrige]);
  assert.equal(vigente?.eventId, "EVT-C");
  assert.equal(cobertura(vigente).faltanteTotal, 0);
});

test("cadena con S1: una respuesta antigua no cambia el faltante (no se suman tramos)", () => {
  const vieja = conTramos("A", [{ quantity: 120, unit: "plancha", date: "2026-12-15", time: null }], "2026-12-14T08:00:00-03:00");
  assert.equal(decidirLlegada(rosa, vieja, [rosa]).decision, "desfasado");
  assert.equal(cobertura(compromisoVigente([rosa])).faltanteTotal, 50);
});

test("cadena completa sin red: texto de Rosa → intérprete → vigente → cobertura", async () => {
  // Salida grabada del modelo para el texto del mock 03 (sin llamada real).
  const cliente = {
    beta: { messages: { parse: async () => ({
      stop_reason: "end_turn",
      parsed_output: {
        tramos: [
          { quantity: 70, unit: "planchas", date: "2026-12-16", time: null, tentative: false },
          { quantity: 50, unit: "planchas", date: "2026-12-21", time: null, tentative: false },
        ],
        instruccionesAjenas: [],
      },
    }) } },
  } as unknown as Anthropic;
  const linea = obra.purchaseOrderLines.find((l) => l.lineId === "OC-1043-L1")!;
  const contexto: ContextoLinea = {
    workId: obra.workId, revision: 2, lineId: linea.lineId!, materialId: linea.materialId, supplierId: linea.supplierId!,
    unit: linea.unit, openBalance: linea.ordered - linea.received, today: obra.simulatedNow.slice(0, 10),
  };
  const r = await interpretarRespuesta(cliente, { eventId: rosa.eventId, messageId: "MSG-PROV-01", original: rosa.original, receivedAt: rosa.evidence.receivedAt }, contexto);
  assert.equal(r.compromiso.status, "confirmado");
  assert.equal(decidirLlegada(null, r.compromiso).decision, "reemplazar");
  const resultado = cobertura(compromisoVigente([r.compromiso]));
  assert.equal(resultado.faltanteTotal, 50);
  assert.deepEqual(resultado.bloques.filter((b) => b.shortageQuantity > 0).map((b) => b.assignmentId), ["TB3", "TB4"]);
});
