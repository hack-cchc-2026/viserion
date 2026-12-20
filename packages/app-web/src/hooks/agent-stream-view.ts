import type { UIMessage } from "ai";

/** Parte `data-paso` que emite `POST /api/conversation/stream`: solo el nombre de la herramienta. */
export type AgentStreamData = { paso: { herramienta: string } };
export type AgentStreamMessage = UIMessage<unknown, AgentStreamData>;

const PASOS: Record<string, string> = {
  contactar_proveedores: "Consultando al proveedor",
  interpretar_respuesta_proveedor: "Leyendo la respuesta del proveedor",
  evaluar_cuadrillas: "Revisando la cobertura por bloque",
  redistribuir_carga: "Buscando otro frente para la cuadrilla",
  confirmar_propuesta: "Revisando las aprobaciones",
  notificar_usuarios: "Avisando a los responsables",
};

/** Nombre de obra para cada herramienta; nunca muestra el nombre técnico. */
export function stepLabel(herramienta: string): string {
  return PASOS[herramienta] ?? "Revisando la obra";
}

/**
 * Mensaje legible de un error de la transmisión. Las rutas responden `{ ok: false, error }`; el transporte
 * del AI SDK entrega ese cuerpo como texto del error.
 */
export function streamErrorMessage(error: Error | undefined): string | null {
  if (!error) return null;
  try {
    const cuerpo = JSON.parse(error.message) as { error?: unknown };
    if (typeof cuerpo.error === "string" && cuerpo.error.trim()) return cuerpo.error;
  } catch {
    // No era JSON: es el texto que mandó el servidor dentro de la transmisión.
  }
  return error.message.trim() || "No pude completar la operación. Vuelve a intentarlo.";
}

export type AgentStreamView = {
  /** Texto que la persona acaba de enviar, mientras la conversación del servidor no lo incluye. */
  userText: string | null;
  /** Texto del agente desde su último paso con herramienta, como el mensaje que queda guardado. */
  agentText: string;
  /** Pasos del agente en orden, ya en lenguaje de obra y sin repetir el último. */
  steps: string[];
};

/** Estado visible del turno en curso a partir de los mensajes de `useChat`. */
export function agentStreamView(messages: readonly AgentStreamMessage[]): AgentStreamView {
  const user = [...messages].reverse().find((m) => m.role === "user");
  const agent = [...messages].reverse().find((m) => m.role === "assistant");
  const userText = user ? user.parts.map((part) => (part.type === "text" ? part.text : "")).join("").trim() || null : null;
  // Como en el mensaje que se guarda, solo cuenta el texto escrito después de la última herramienta.
  let agentText = "";
  const steps: string[] = [];
  for (const part of agent?.parts ?? []) {
    if (part.type === "text") agentText += part.text;
    if (part.type !== "data-paso") continue;
    agentText = "";
    const label = stepLabel(part.data.herramienta);
    if (steps.at(-1) !== label) steps.push(label);
  }
  return { userText, agentText, steps };
}
