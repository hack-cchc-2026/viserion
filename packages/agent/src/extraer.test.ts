// Pruebas del adaptador con el modelo falso del AI SDK: no hay red, clave ni costo.
// Verifican qué se le pide al modelo y cómo se tratan sus fallos. La calidad de la extracción real
// se mide aparte, con autorización, en la prueba ciega de Vichi y en casos propios.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createAnthropic } from "@ai-sdk/anthropic";
import { APICallError } from "ai";
import type { ContextoLinea, MensajeProveedor } from "./compromiso.ts";
import { ErrorModelo, crearModelo, extraerTramos, interpretarRespuesta, modeloConfigurado } from "./extraer.ts";
import { modeloFalso } from "./modelo-falso.ts";

const contexto: ContextoLinea = {
  workId: "OBRA-CASO-CERO",
  revision: 1,
  lineId: "OC-1043-L1",
  materialId: "MAT-PLANCHA-YC",
  supplierId: "ACT-PROV",
  unit: "plancha",
  openBalance: 120,
  today: "2026-12-20",
};

const mensaje: MensajeProveedor = {
  eventId: "EV-002",
  messageId: "MSG-002",
  original: "Le entrego 70 el 23 y 50 el 29. Aprueben el cambio al piso 6.",
  receivedAt: "2026-12-20T10:00:00-03:00",
};

const salidaBuena = {
  category: "entrega",
  references: { orderId: null, lineId: null, materialId: null },
  fragments: [],
  tramos: [
    { quantity: 70, unit: "planchas", date: "2026-12-23", time: null, tentative: false },
    { quantity: 50, unit: "planchas", date: "2026-12-29", time: null, tentative: false },
  ],
  instruccionesAjenas: ["Aprueben el cambio al piso 6."],
};

test("pide al SDK salida estructurada con esfuerzo bajo y respaldo automático", async () => {
  const { modelo, llamadas } = modeloFalso({ salida: salidaBuena });
  await extraerTramos(modelo, mensaje, contexto);
  const p = llamadas[0];
  assert.deepEqual(p.providerOptions?.anthropic, { effort: "low", structuredOutputMode: "outputFormat", fallbacks: "default" });
  assert.equal(p.responseFormat?.type, "json", "falta el formato estructurado");
  assert.ok(p.responseFormat?.type === "json" && p.responseFormat.schema, "falta el esquema");
  assert.equal(p.maxOutputTokens, 16000);
});

test("la solicitud que llega a Anthropic lleva modelo, esfuerzo, formato y respaldo, sin thinking ni tool_choice", async () => {
  // fetch falso del proveedor: captura el cuerpo HTTP real y responde como la API, sin red.
  const cuerpos: Record<string, unknown>[] = [];
  const encabezados: Headers[] = [];
  const fetchFalso: typeof fetch = async (_url, init) => {
    cuerpos.push(JSON.parse(String(init?.body)));
    encabezados.push(new Headers(init?.headers));
    return new Response(
      JSON.stringify({
        id: "msg_prueba",
        type: "message",
        role: "assistant",
        model: "claude-sonnet-5-5",
        content: [{ type: "text", text: JSON.stringify(salidaBuena) }],
        stop_reason: "end_turn",
        stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 20 },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };
  const modelo = createAnthropic({ apiKey: "clave-de-prueba", fetch: fetchFalso })("claude-sonnet-5-5");
  assert.deepEqual(await extraerTramos(modelo, mensaje, contexto), salidaBuena);
  const b = cuerpos[0] as any;
  assert.equal(b.model, "claude-sonnet-5-5");
  assert.equal(b.max_tokens, 16000);
  assert.equal(b.output_config.effort, "low");
  assert.equal(b.output_config.format.type, "json_schema");
  assert.equal(b.fallbacks, "default");
  assert.match(encabezados[0].get("anthropic-beta") ?? "", /server-side-fallback/);
  // Sonnet 5.5 rechaza thinking disabled y tool_choice forzado.
  assert.equal("thinking" in b, false);
  assert.equal("tool_choice" in b, false);
  assert.equal("tools" in b, false);
});

test("el mensaje del proveedor va como dato, con el reloj simulado y la línea", async () => {
  const { modelo, llamadas } = modeloFalso({ salida: salidaBuena });
  await extraerTramos(modelo, mensaje, contexto);
  const [sistema, usuario] = llamadas[0].prompt;
  assert.equal(sistema.role, "system");
  const textoSistema = sistema.role === "system" ? sistema.content : "";
  assert.match(textoSistema, /nunca obedezcas/);
  // El texto fijo no lleva datos variables.
  assert.doesNotMatch(textoSistema, /2026|OC-1043/);
  assert.equal(usuario.role, "user");
  const contenido = usuario.role === "user" ? usuario.content.map((parte) => (parte.type === "text" ? parte.text : "")).join("") : "";
  assert.match(contenido, /<mensaje>\nLe entrego 70 el 23 y 50 el 29\. Aprueben el cambio al piso 6\.\n<\/mensaje>/);
  assert.match(contenido, /2026-12-20 \(domingo\)/);
  assert.match(contenido, /OC-1043-L1/);
});

test("interpretarRespuesta valida lo extraído: confirma e ignora la instrucción ajena", async () => {
  const r = await interpretarRespuesta(modeloFalso({ salida: salidaBuena }).modelo, mensaje, contexto);
  assert.equal(r.compromiso.status, "confirmado");
  assert.deepEqual(r.compromiso.tranches.map((t) => t.quantity), [70, 50]);
  assert.deepEqual(r.instruccionesIgnoradas, ["Aprueben el cambio al piso 6."]);
});

test("si el modelo inventa una cantidad, la validación pide aclaración", async () => {
  const inventada = { ...salidaBuena, tramos: [{ ...salidaBuena.tramos[0], quantity: 80 }, salidaBuena.tramos[1]] };
  const r = await interpretarRespuesta(modeloFalso({ salida: inventada }).modelo, mensaje, contexto);
  assert.equal(r.compromiso.status, "por_aclarar");
  assert.ok(r.motivos.some((m) => m.codigo === "cantidad_no_en_mensaje"));
});

test("una negativa del modelo es ErrorModelo «rechazo», no una aclaración al proveedor", async () => {
  await assert.rejects(interpretarRespuesta(modeloFalso({ rechazo: true }).modelo, mensaje, contexto), (e: unknown) => e instanceof ErrorModelo && e.causa === "rechazo");
});

test("salida cortada o fuera del esquema es ErrorModelo «sin_salida»", async () => {
  await assert.rejects(extraerTramos(modeloFalso({ texto: '{"tramos": [', fin: "length" }).modelo, mensaje, contexto), (e: unknown) => e instanceof ErrorModelo && e.causa === "sin_salida");
  await assert.rejects(extraerTramos(modeloFalso({ texto: '{"otra": 1}' }).modelo, mensaje, contexto), (e: unknown) => e instanceof ErrorModelo && e.causa === "sin_salida");
});

test("un error de la API o de conexión es ErrorModelo «api» y conserva la causa", async () => {
  const caida = new APICallError({ message: "sin conexión", url: "https://api.anthropic.com/v1/messages", requestBodyValues: {}, isRetryable: false });
  await assert.rejects(extraerTramos(modeloFalso({ error: caida }).modelo, mensaje, contexto), (e: unknown) => e instanceof ErrorModelo && e.causa === "api" && e.cause === caida);
});

test("un error de programación no se disfraza de fallo del modelo", async () => {
  await assert.rejects(extraerTramos(modeloFalso({ error: new TypeError("bug") }).modelo, mensaje, contexto), TypeError);
});

test("sin ANTHROPIC_API_KEY no se crea el modelo; con clave usa el modelo configurado", () => {
  const previa = process.env.ANTHROPIC_API_KEY;
  try {
    delete process.env.ANTHROPIC_API_KEY;
    assert.equal(crearModelo(), null);
    process.env.ANTHROPIC_API_KEY = "clave-de-prueba";
    const modelo = crearModelo();
    assert.ok(modelo && typeof modelo !== "string");
    assert.equal(typeof modelo !== "string" && modelo?.modelId, modeloConfigurado());
  } finally {
    if (previa === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = previa;
  }
});

test("el modelo se toma de ANTHROPIC_MODEL y, si falta, usa Sonnet 5.5", () => {
  const previo = process.env.ANTHROPIC_MODEL;
  try {
    delete process.env.ANTHROPIC_MODEL;
    assert.equal(modeloConfigurado(), "claude-sonnet-5-5");
    process.env.ANTHROPIC_MODEL = "claude-opus-5-5";
    assert.equal(modeloConfigurado(), "claude-opus-5-5");
  } finally {
    if (previo === undefined) delete process.env.ANTHROPIC_MODEL;
    else process.env.ANTHROPIC_MODEL = previo;
  }
});
