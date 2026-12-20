import { test } from "node:test";
import assert from "node:assert/strict";
import { agentStreamView, stepLabel, streamErrorMessage, type AgentStreamMessage } from "./agent-stream-view.ts";

test("pasos en lenguaje de obra, sin repeticiones, y solo el texto posterior a la última herramienta", () => {
  const messages: AgentStreamMessage[] = [
    { id: "u", role: "user", parts: [{ type: "text", text: " ¿Cómo vamos con tabiques? " }] },
    {
      id: "a",
      role: "assistant",
      parts: [
        { type: "text", text: "Primero reviso la cobertura." },
        { type: "data-paso", data: { herramienta: "evaluar_cuadrillas" } },
        { type: "data-paso", data: { herramienta: "evaluar_cuadrillas" } },
        { type: "data-paso", data: { herramienta: "redistribuir_carga" } },
        { type: "text", text: "Faltan 50 planchas; " },
        { type: "text", text: "propongo el piso 6." },
      ],
    },
  ];
  assert.deepEqual(agentStreamView(messages), {
    userText: "¿Cómo vamos con tabiques?",
    agentText: "Faltan 50 planchas; propongo el piso 6.",
    steps: ["Revisando la cobertura por bloque", "Buscando otro frente para la cuadrilla"],
  });
  assert.equal(stepLabel("herramienta_desconocida"), "Revisando la obra");
});

test("sin respuesta todavía: muestra lo enviado y nada del agente", () => {
  assert.deepEqual(agentStreamView([{ id: "u", role: "user", parts: [{ type: "text", text: "hola" }] }]), {
    userText: "hola",
    agentText: "",
    steps: [],
  });
});

test("errores: usa el campo error del cuerpo JSON o el texto de la transmisión", () => {
  assert.equal(streamErrorMessage(undefined), null);
  assert.equal(
    streamErrorMessage(new Error(JSON.stringify({ ok: false, error: "El agente está en pausa." }))),
    "El agente está en pausa.",
  );
  assert.equal(streamErrorMessage(new Error("No pude completar la operación.")), "No pude completar la operación.");
  assert.equal(streamErrorMessage(new Error("  ")), "No pude completar la operación. Vuelve a intentarlo.");
});
