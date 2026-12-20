// Modelo falso del AI SDK para pruebas y ensayos sin red, clave ni costo (MockLanguageModelV4 de
// ai/test). Devuelve una salida grabada, un rechazo o un error, y guarda lo que se le pidió.
import { MockLanguageModelV4 } from "ai/test";
import type { ModeloLenguaje } from "./extraer.ts";

export type RespuestaFalsa = { salida: unknown } | { rechazo: true } | { texto: string; fin?: "stop" | "length" } | { error: Error };

const uso = {
  inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 20, text: 20, reasoning: undefined },
};

export function modeloFalso(respuesta: RespuestaFalsa = { salida: { tramos: [], instruccionesAjenas: [] } }) {
  const estado = { llamadas: 0 };
  const mock = new MockLanguageModelV4({
    doGenerate: async () => {
      estado.llamadas++;
      if ("error" in respuesta) throw respuesta.error;
      if ("rechazo" in respuesta) return { content: [], finishReason: { unified: "content-filter", raw: "refusal" }, usage: uso, warnings: [] };
      const texto = "salida" in respuesta ? JSON.stringify(respuesta.salida) : respuesta.texto;
      const fin = "fin" in respuesta && respuesta.fin ? respuesta.fin : "stop";
      return { content: [{ type: "text", text: texto }], finishReason: { unified: fin, raw: undefined }, usage: uso, warnings: [] };
    },
  });
  return { modelo: mock as ModeloLenguaje, estado, llamadas: mock.doGenerateCalls };
}
