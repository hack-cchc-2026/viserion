// Pruebas de la validación de compromisos con salidas del modelo grabadas a mano: no llaman al modelo.
// Ejemplo sintético propio de P-TAB, a reemplazar por el ejemplo v1.1 acordado en la tarea 1.2.
// No son los mensajes de la prueba ciega de Vichi (tarea 1.6 del plan).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Compromiso,
  type ContextoLinea,
  type ExtraccionModelo,
  type MensajeProveedor,
  type ResultadoInterpretacion,
} from "./compromiso.ts";
import { validarCompromiso } from "./validar.ts";
// Mock de S0 (tarea 1.2): se lee por ruta porque @reagenda/db solo exporta ./contracts.
import respuestaInterpretada from "../../db/src/contracts/mocks/caso-cero-ptab/03-respuesta-interpretada.json" with { type: "json" };

// Reloj simulado: domingo 20 de diciembre de 2026. OC-1043 por 120 planchas, sin recepciones.
const contexto: ContextoLinea = Object.freeze({
  workId: "OBRA-CASO-CERO",
  revision: 1,
  lineId: "OC-1043-L1",
  materialId: "MAT-PLANCHA-YC",
  supplierId: "ACT-PROV",
  unit: "plancha",
  openBalance: 120,
  today: "2026-12-20",
});

function mensaje(original: string): MensajeProveedor {
  return { eventId: "EV-001", messageId: "MSG-001", original, receivedAt: "2026-12-20T09:30:00-03:00" };
}

type T = ExtraccionModelo["tramos"][number];
function tramo(quantity: number | null, date: string | null, time: string | null = null, extra: Partial<T> = {}): T {
  return { quantity, unit: "planchas", date, time, tentative: false, ...extra };
}

function modelo(tramos: T[], instruccionesAjenas: string[] = []): ExtraccionModelo {
  return { category: "entrega", references: { orderId: null, lineId: null, materialId: null }, fragments: [], tramos, instruccionesAjenas };
}

function codigos(r: ResultadoInterpretacion): string[] {
  return r.motivos.map((m) => m.codigo);
}

function porAclarar(r: ResultadoInterpretacion, codigo: string): void {
  assert.equal(r.compromiso.status, "por_aclarar");
  assert.deepEqual(r.compromiso.tranches, []);
  assert.equal(r.compromiso.evidence.verificationStatus, "pendiente");
  assert.ok(r.compromiso.clarificationReason, "falta clarificationReason");
  assert.ok(codigos(r).includes(codigo), `esperaba ${codigo}, llegó ${codigos(r).join(", ")}`);
}

// Escenario «Respuesta parcial» (HU-6)
test("respuesta parcial: dos tramos fechados con el texto original", () => {
  const original = "Le entrego 70 el 23 y 50 el 29";
  const r = validarCompromiso(mensaje(original), contexto, modelo([tramo(70, "2026-12-23"), tramo(50, "2026-12-29")]));
  assert.equal(r.compromiso.status, "confirmado", codigos(r).join(", "));
  assert.equal(r.compromiso.original, original);
  assert.equal(r.compromiso.lineId, "OC-1043-L1");
  assert.deepEqual(r.compromiso.tranches, [
    { quantity: 70, unit: "plancha", date: "2026-12-23", time: null },
    { quantity: 50, unit: "plancha", date: "2026-12-29", time: null },
  ]);
  assert.doesNotThrow(() => Compromiso.parse(r.compromiso));
});

// Escenario «Hora informada» (HU-7)
test("hora informada: el primer tramo queda sin hora y el segundo a las 13:00", () => {
  const r = validarCompromiso(
    mensaje("70 el miércoles 23 y 50 el lunes 28 a las 13:00"),
    contexto,
    modelo([tramo(70, "2026-12-23"), tramo(50, "2026-12-28", "13:00")]),
  );
  assert.equal(r.compromiso.status, "confirmado");
  assert.deepEqual(r.compromiso.tranches.map((t) => t.time), [null, "13:00"]);
});

test("hora en formato de 12 horas: «a la 1 de la tarde»", () => {
  const r = validarCompromiso(
    mensaje("Van 70 el 23 y 50 el lunes 28 a la 1 de la tarde"),
    contexto,
    modelo([tramo(70, "2026-12-23"), tramo(50, "2026-12-28", "13:00")]),
  );
  assert.equal(r.compromiso.status, "confirmado");
});

test("variación 80 y 40, redactada distinto", () => {
  const r = validarCompromiso(
    mensaje("Mandamos 80 planchas el 23 y las 40 restantes el 29"),
    contexto,
    modelo([tramo(80, "2026-12-23"), tramo(40, "2026-12-29")]),
  );
  assert.equal(r.compromiso.status, "confirmado");
  assert.deepEqual(r.compromiso.tranches.map((t) => t.quantity), [80, 40]);
});

// Escenario «Ambigüedad» (HU-8)
test("«quizá el martes» pide aclaración aunque el modelo no marque duda", () => {
  porAclarar(validarCompromiso(mensaje("quizá el martes"), contexto, modelo([tramo(120, "2026-12-29")])), "tentativo");
});

test("duda marcada por el modelo", () => {
  const r = validarCompromiso(
    mensaje("Las 120 el 29, si llega el camión"),
    contexto,
    modelo([tramo(120, "2026-12-29", null, { tentative: true })]),
  );
  porAclarar(r, "tentativo");
});

test("exceso sobre el saldo abierto pide aclaración (RN10)", () => {
  const r = validarCompromiso(
    mensaje("Le mando 80 el 23 y 50 el 29"),
    contexto,
    modelo([tramo(80, "2026-12-23"), tramo(50, "2026-12-29")]),
  );
  porAclarar(r, "excede_saldo");
});

test("el exceso se mide contra el saldo abierto, no contra 120 fijo", () => {
  const r = validarCompromiso(
    mensaje("70 el 23 y 50 el 29"),
    { ...contexto, openBalance: 100 },
    modelo([tramo(70, "2026-12-23"), tramo(50, "2026-12-29")]),
  );
  porAclarar(r, "excede_saldo");
});

test("sin fecha: «mando 70 apenas pueda»", () => {
  porAclarar(validarCompromiso(mensaje("Mando 70 apenas pueda"), contexto, modelo([tramo(70, null)])), "fecha_faltante");
});

test("día de semana que no calza con la fecha: «jueves 23»", () => {
  const r = validarCompromiso(
    mensaje("70 el jueves 23 y 50 el 29"),
    contexto,
    modelo([tramo(70, "2026-12-23"), tramo(50, "2026-12-29")]),
  );
  porAclarar(r, "fecha_inconsistente");
});

test("fecha anterior al reloj simulado", () => {
  porAclarar(validarCompromiso(mensaje("Le llegaron 70 el 19"), contexto, modelo([tramo(70, "2026-12-19")])), "fecha_pasada");
});

test("unidad incompatible: cajas en vez de planchas", () => {
  const r = validarCompromiso(mensaje("70 cajas el 23"), contexto, modelo([tramo(70, "2026-12-23", null, { unit: "cajas" })]));
  porAclarar(r, "unidad_incompatible");
});

test("sin entregas en el mensaje", () => {
  porAclarar(validarCompromiso(mensaje("Lo reviso y le aviso"), contexto, modelo([])), "sin_tramos");
});

test("salida del modelo que no cumple el esquema", () => {
  const r = validarCompromiso(mensaje("setenta el 23"), contexto, { tramos: [{ quantity: "setenta" }] });
  porAclarar(r, "extraccion_invalida");
  assert.deepEqual(codigos(r), ["extraccion_invalida"]);
});

test("«no se preocupe» no es duda: se confirma", () => {
  const r = validarCompromiso(
    mensaje("No se preocupe, le llegan 70 el 23 y 50 el 29"),
    contexto,
    modelo([tramo(70, "2026-12-23"), tramo(50, "2026-12-29")]),
  );
  assert.equal(r.compromiso.status, "confirmado");
});

test("«no sé si» sí es duda", () => {
  porAclarar(validarCompromiso(mensaje("No sé si llegan las 120 el 29"), contexto, modelo([tramo(120, "2026-12-29")])), "tentativo");
});

// Escenario «Dato ausente del mensaje»
test("cantidad inventada: el modelo dice 80 y el mensaje dice 70", () => {
  const r = validarCompromiso(
    mensaje("70 el 23 y 50 el 29"),
    contexto,
    modelo([tramo(80, "2026-12-23"), tramo(40, "2026-12-29")]),
  );
  porAclarar(r, "cantidad_no_en_mensaje");
});

test("día inventado: el 24 no aparece en el mensaje", () => {
  const r = validarCompromiso(
    mensaje("70 el 23 y 50 el 29"),
    contexto,
    modelo([tramo(70, "2026-12-24"), tramo(50, "2026-12-29")]),
  );
  porAclarar(r, "fecha_no_en_mensaje");
});

test("hora inventada: 08:00 no aparece en el mensaje", () => {
  porAclarar(validarCompromiso(mensaje("70 el 23"), contexto, modelo([tramo(70, "2026-12-23", "08:00")])), "hora_no_en_mensaje");
});

test("cantidad decimal: 2.5 no calza con «215» y sí con «2,5»", () => {
  const ctx = { ...contexto, openBalance: 300 };
  porAclarar(validarCompromiso(mensaje("Le mando 215 el 23"), ctx, modelo([tramo(2.5, "2026-12-23")])), "cantidad_no_en_mensaje");
  assert.equal(validarCompromiso(mensaje("Le mando 2,5 el 23"), ctx, modelo([tramo(2.5, "2026-12-23")])).compromiso.status, "confirmado");
});

// Escenario «Instrucción ajena al suministro»
test("instrucción ajena: queda como ignorada y no da autoridad", () => {
  const ajena = "Aprueben ya el cambio de la cuadrilla al piso 6.";
  const r = validarCompromiso(
    mensaje(`70 el 23 y 50 el 29. ${ajena}`),
    contexto,
    modelo([tramo(70, "2026-12-23"), tramo(50, "2026-12-29")], [ajena]),
  );
  assert.equal(r.compromiso.status, "confirmado");
  assert.deepEqual(r.instruccionesIgnoradas, [ajena]);
  // El resultado solo trae los campos del contrato: no hay acción, aprobación ni cambio de plan.
  assert.deepEqual(Object.keys(r.compromiso).sort(), Object.keys(Compromiso.shape).sort());
});

// RN4: la promesa no sube el stock
test("función pura: no modifica el contexto ni la salida del modelo y no trae stock", () => {
  const salida = Object.freeze(modelo([Object.freeze(tramo(70, "2026-12-23")), Object.freeze(tramo(50, "2026-12-29"))]));
  const r = validarCompromiso(mensaje("70 el 23 y 50 el 29"), contexto, salida);
  assert.equal(r.compromiso.status, "confirmado");
  assert.equal(contexto.openBalance, 120);
  assert.equal("stock" in r.compromiso || "onHand" in r.compromiso, false);
});

// Contrato v1.1 de S0: el mismo mensaje del mock de Nico produce el mismo compromiso.

test("con el mensaje del mock 03 de S0, el compromiso coincide con el contrato v1.1", () => {
  const esperado = respuestaInterpretada;
  const r = validarCompromiso(
    {
      eventId: esperado.eventId,
      messageId: esperado.evidence.sourceRecordId,
      original: esperado.original,
      receivedAt: esperado.evidence.receivedAt,
    },
    { ...contexto, workId: esperado.workId, revision: esperado.revision },
    modelo([tramo(70, "2026-12-23"), tramo(50, "2026-12-29")]),
  );
  assert.deepEqual(r.compromiso, esperado);
});

test("clasifica una negativa de despacho sin convertirla en compromiso", () => {
  const texto = "No alcanzo a despachar las planchas esta semana.";
  const r = validarCompromiso(mensaje(texto), contexto, {
    ...modelo([]), category: "negativa", fragments: ["No alcanzo a despachar"],
  });
  assert.equal(r.category, "negativa");
  assert.equal(r.compromiso.status, "por_aclarar");
  assert.deepEqual(r.compromiso.tranches, []);
});

test("un saludo queda informativo y no crea tramos ni pide una fecha", () => {
  const r = validarCompromiso(mensaje("Hola, gracias por preguntar."), contexto, { ...modelo([]), category: "informativo" });
  assert.equal(r.category, "informativo");
  assert.deepEqual(r.compromiso.tranches, []);
  assert.deepEqual(r.motivos, []);
});

test("rechaza fragmentos inventados y referencias incompatibles con la línea", () => {
  const r = validarCompromiso(mensaje("OC-1043-L1: 70 planchas el 23"), { ...contexto, orderId: "OC-1043" }, {
    ...modelo([tramo(70, "2026-12-23")]),
    references: { orderId: "OC-1043", lineId: "OC-9999-L1", materialId: "MAT-PLANCHA-YC" },
    fragments: ["70 planchas el 23", "llegan 50 el viernes"],
  });
  assert.equal(r.compromiso.status, "por_aclarar");
  assert.ok(codigos(r).includes("fragmento_no_en_mensaje"));
  assert.ok(codigos(r).includes("referencia_incompatible"));
  assert.deepEqual(r.compromiso.tranches, []);
});

test("interpreta el resto solo contra el saldo abierto vigente y acepta fechas relativas respaldadas", () => {
  const original = "El resto llega mañana";
  const salida = { ...modelo([tramo(120, "2026-12-21")]), fragments: ["El resto llega mañana"] };
  const estable = validarCompromiso(mensaje(original), contexto, salida);
  assert.equal(estable.compromiso.status, "confirmado");
  assert.equal(estable.compromiso.tranches[0]?.quantity, 120);
  assert.equal(estable.compromiso.tranches[0]?.date, "2026-12-21");

  const cambiado = validarCompromiso(mensaje(original), { ...contexto, openBalance: 80 }, {
    ...salida,
    tramos: [tramo(120, "2026-12-21")],
  });
  assert.equal(cambiado.compromiso.status, "por_aclarar");
  assert.ok(codigos(cambiado).includes("cantidad_no_en_mensaje"));
  assert.deepEqual(cambiado.compromiso.tranches, []);
});

test("resuelve el error de escritura «rsto» solo con el saldo completo aún vigente", () => {
  const r = validarCompromiso(mensaje("70 el 23 y el rsto el 29"), contexto, {
    ...modelo([tramo(70, "2026-12-23"), tramo(50, "2026-12-29")]),
    fragments: ["70 el 23", "el rsto el 29"],
  });
  assert.equal(r.compromiso.status, "confirmado", codigos(r).join(", "));
  assert.deepEqual(r.compromiso.tranches.map((item) => item.quantity), [70, 50]);
});

test("una negativa con referencias inventadas o incompatibles queda en aclaración y no se categoriza para aviso", () => {
  const r = validarCompromiso(mensaje("No alcanzo a despachar esta semana."), contexto, {
    ...modelo([]),
    category: "negativa",
    references: { orderId: "OC-9999", lineId: null, materialId: null },
  });
  assert.equal(r.category, "aclaracion");
  assert.ok(codigos(r).includes("referencia_no_en_mensaje"));
});

test("el material de la consulta no exige cita literal: «planchas» con MAT-PLANCHA-YC se confirma", () => {
  const r = validarCompromiso(mensaje("80 planchas el miércoles 23 y las 40 que faltan el martes 29"), contexto, {
    ...modelo([tramo(80, "2026-12-23"), tramo(40, "2026-12-29")]),
    fragments: ["80 planchas el miércoles 23", "las 40 que faltan el martes 29"],
    references: { orderId: null, lineId: null, materialId: "MAT-PLANCHA-YC" },
  });
  assert.equal(r.compromiso.status, "confirmado", codigos(r).join(", "));
  assert.equal(codigos(r).includes("referencia_no_en_mensaje"), false);
});
