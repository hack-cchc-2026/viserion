// Modelo real envuelto con un middleware del AI SDK que anota tokens y latencia de cada llamada.
// Solo para los scripts manuales que gastan tokens (probar:modelo y ensayo:api).
import { wrapLanguageModel } from "ai";
import { crearModelo, type ModeloLenguaje } from "../src/extraer.ts";

export function modeloMedido() {
  const base = crearModelo();
  if (!base || typeof base === "string") throw new Error("Falta ANTHROPIC_API_KEY en .env.");
  const registro = { entrada: 0, salida: 0, llamadas: [] as string[] };
  const modelo: ModeloLenguaje = wrapLanguageModel({
    model: base as Parameters<typeof wrapLanguageModel>[0]["model"],
    middleware: {
      specificationVersion: "v4",
      wrapGenerate: async ({ doGenerate }) => {
        const inicio = Date.now();
        const r = await doGenerate();
        const entrada = r.usage.inputTokens.total ?? 0;
        const salida = r.usage.outputTokens.total ?? 0;
        registro.entrada += entrada;
        registro.salida += salida;
        registro.llamadas.push(`${((Date.now() - inicio) / 1000).toFixed(1)} s, ${entrada}/${salida} tokens`);
        return r;
      },
    },
  });
  return { modelo, registro };
}
