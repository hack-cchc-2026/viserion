// Escenario «Repetición o desfase» de supply-confirmation y RN10, con el compromiso del mock 03 de S0.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Compromiso } from "./compromiso.ts";
import { compromisoVigente, decidirLlegada } from "./vigencia.ts";
import respuestaInterpretada from "../../db/src/contracts/mocks/caso-cero-ptab/03-respuesta-interpretada.json" with { type: "json" };

const base = respuestaInterpretada as Compromiso;

// Variante del compromiso de Rosa con otro mensaje, hora, revisión o estado.
function variante(id: string, cambios: { receivedAt?: string; revision?: number; status?: Compromiso["status"]; tranches?: Compromiso["tranches"] } = {}): Compromiso {
  const c = structuredClone(base);
  c.eventId = `EVT-${id}`;
  c.evidence.sourceRecordId = `MSG-${id}`;
  if (cambios.receivedAt) c.evidence.receivedAt = c.evidence.observedAt = cambios.receivedAt;
  if (cambios.revision !== undefined) c.revision = c.evidence.revision = cambios.revision;
  if (cambios.status) {
    c.status = cambios.status;
    if (cambios.status === "por_aclarar") {
      c.tranches = [];
      c.clarificationReason = "La respuesta expresa duda.";
      c.evidence.verificationStatus = "pendiente";
    }
  }
  if (cambios.tranches) c.tranches = cambios.tranches;
  return c;
}

const corrige = variante("02", {
  receivedAt: "2026-12-20T09:00:00-03:00",
  tranches: [{ quantity: 120, unit: "plancha", date: "2026-12-23", time: null }],
});

test("el mismo evento dos veces es duplicado", () => {
  assert.deepEqual(decidirLlegada(base, structuredClone(base)), { decision: "duplicado" });
});

test("el mismo mensaje del proveedor reentregado con otro eventId también es duplicado", () => {
  const reentrega = structuredClone(base);
  reentrega.eventId = "EVT-COMP-OC1043-REENVIO";
  assert.deepEqual(decidirLlegada(base, reentrega), { decision: "duplicado" });
});

test("un mensaje repetido que había quedado por aclarar sigue siendo duplicado", () => {
  const duda = variante("03", { receivedAt: "2026-12-20T09:30:00-03:00", status: "por_aclarar" });
  assert.deepEqual(decidirLlegada(base, structuredClone(duda), [base, duda]), { decision: "duplicado" });
});

test("una respuesta recibida antes que la vigente es desfasada y no la reemplaza", () => {
  const vieja = variante("00", { receivedAt: "2026-12-20T08:00:00-03:00" });
  assert.deepEqual(decidirLlegada(base, vieja), { decision: "desfasado" });
});

test("una revisión anterior es desfasada aunque llegue después (no se retrocede de versión)", () => {
  const revAnterior = variante("04", { receivedAt: "2026-12-20T10:00:00-03:00", revision: 1 });
  assert.deepEqual(decidirLlegada(base, revAnterior), { decision: "desfasado" });
});

test("las horas se comparan como instantes, no como texto, aunque cambie la zona horaria", () => {
  // 11:30Z son las 08:30 en Santiago: posterior a las 08:15 del vigente.
  const enUtc = variante("05", { receivedAt: "2026-12-20T11:30:00Z" });
  assert.deepEqual(decidirLlegada(base, enUtc), { decision: "reemplazar" });
});

test("una corrección posterior reemplaza a la anterior sin sumar cantidades", () => {
  assert.deepEqual(decidirLlegada(base, corrige), { decision: "reemplazar" });
  const vigente = compromisoVigente([base, corrige])!;
  assert.equal(vigente.eventId, corrige.eventId);
  assert.equal(vigente.tranches.reduce((s, t) => s + t.quantity, 0), 120);
});

test("una respuesta posterior por aclarar no altera lo confirmado (RN10)", () => {
  const duda = variante("06", { receivedAt: "2026-12-20T10:00:00-03:00", status: "por_aclarar" });
  assert.deepEqual(decidirLlegada(base, duda), { decision: "aclarar" });
  assert.equal(compromisoVigente([base, duda])!.eventId, base.eventId);
});

test("una confirmación anterior a una duda más nueva tampoco se aplica", () => {
  const duda = variante("07", { receivedAt: "2026-12-20T10:00:00-03:00", status: "por_aclarar" });
  const intermedia = variante("08", { receivedAt: "2026-12-20T09:00:00-03:00" });
  assert.deepEqual(decidirLlegada(base, intermedia, [base, duda]), { decision: "desfasado" });
});

test("sin vigente, la primera confirmación se aplica y la primera duda pide aclaración", () => {
  assert.deepEqual(decidirLlegada(null, base), { decision: "reemplazar" });
  assert.deepEqual(decidirLlegada(null, variante("09", { status: "por_aclarar" })), { decision: "aclarar" });
});

test("el vigente no depende del orden en que se leen los compromisos", () => {
  const vieja = variante("00", { receivedAt: "2026-12-20T08:00:00-03:00" });
  const duda = variante("06", { receivedAt: "2026-12-20T10:00:00-03:00", status: "por_aclarar" });
  const ordenes = [[vieja, base, corrige, duda], [duda, corrige, base, vieja], [corrige, duda, vieja, base]];
  for (const o of ordenes) assert.equal(compromisoVigente(o)!.eventId, corrige.eventId);
});

test("sin confirmados no hay vigente", () => {
  assert.equal(compromisoVigente([variante("09", { status: "por_aclarar" })]), null);
  assert.equal(compromisoVigente([]), null);
});

test("compromisos de otra línea no se mezclan", () => {
  const otra = structuredClone(corrige);
  otra.lineId = "OC-1038-L1";
  assert.throws(() => decidirLlegada(base, otra), /otra línea/);
  assert.throws(() => compromisoVigente([base, otra]), /Se mezclan/);
});
