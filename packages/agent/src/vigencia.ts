// Compromiso vigente por línea (S3, tarea 2.1, etapa «Después de H4»).
// Escenario «Repetición o desfase» de supply-confirmation: ante el mismo evento dos veces o una
// versión anterior se conserva el último compromiso válido, sin sumar cantidades ni retroceder.
// Escenarios «Respuesta ambigua» y «Exceso sobre el saldo» (RN10): lo que queda por aclarar no
// reemplaza lo confirmado. Funciones puras.
import type { Compromiso } from "./compromiso.ts";

export type Llegada =
  // El nuevo compromiso pasa a ser el vigente y reemplaza al anterior (no se suman tramos).
  | { decision: "reemplazar" }
  // Mismo evento o mismo mensaje del proveedor ya procesado.
  | { decision: "duplicado" }
  // Más antiguo que lo último recibido de la línea: revisión menor o recibido antes.
  | { decision: "desfasado" }
  // Válido en orden, pero por aclarar: se pide aclaración y lo confirmado sigue igual.
  | { decision: "aclarar" };

// Orden total y determinista: revisión, luego hora de recepción y, solo ante empate, eventId.
function comparar(a: Compromiso, b: Compromiso): number {
  if (a.revision !== b.revision) return a.revision - b.revision;
  const t = Date.parse(a.evidence.receivedAt) - Date.parse(b.evidence.receivedAt);
  if (t !== 0) return t;
  return a.eventId < b.eventId ? -1 : a.eventId > b.eventId ? 1 : 0;
}

function mismaLinea(a: Compromiso, b: Compromiso): boolean {
  return a.workId === b.workId && a.lineId === b.lineId;
}

export function esMismoMensaje(a: Compromiso, b: Compromiso): boolean {
  return a.eventId === b.eventId || (a.evidence.source === b.evidence.source && a.evidence.sourceRecordId === b.evidence.sourceRecordId);
}

// Qué hacer con un compromiso que llega, dado el vigente de su línea.
// `yaRecibidos` permite reconocer un mensaje repetido aunque haya quedado por aclarar.
export function decidirLlegada(vigente: Compromiso | null, nuevo: Compromiso, yaRecibidos: readonly Compromiso[] = []): Llegada {
  if (vigente && !mismaLinea(vigente, nuevo)) {
    throw new Error(`El compromiso ${nuevo.eventId} es de otra línea que el vigente ${vigente.eventId}.`);
  }
  if ((vigente && esMismoMensaje(vigente, nuevo)) || yaRecibidos.some((r) => esMismoMensaje(r, nuevo))) {
    return { decision: "duplicado" };
  }
  // Se compara con lo último recibido de la línea, no solo con el vigente: una confirmación
  // anterior a una respuesta por aclarar más nueva tampoco se aplica.
  const ultimo = [vigente, ...yaRecibidos].reduce<Compromiso | null>((m, c) => (c && (!m || comparar(c, m) > 0) ? c : m), null);
  if (ultimo && comparar(nuevo, ultimo) <= 0) return { decision: "desfasado" };
  if (nuevo.status !== "confirmado") return { decision: "aclarar" };
  return { decision: "reemplazar" };
}

// Vigente entre los compromisos guardados de una línea: el confirmado más reciente.
// No depende del orden de la lista y nunca combina tramos de dos compromisos.
export function compromisoVigente(compromisos: readonly Compromiso[]): Compromiso | null {
  let vigente: Compromiso | null = null;
  for (const c of compromisos) {
    if (c.status !== "confirmado") continue;
    if (vigente && !mismaLinea(vigente, c)) {
      throw new Error(`Se mezclan compromisos de las líneas ${vigente.lineId} y ${c.lineId}.`);
    }
    if (!vigente || comparar(c, vigente) > 0) vigente = c;
  }
  return vigente;
}
