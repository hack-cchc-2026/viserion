// Paso de S3 a S1: tramos del compromiso vigente → entregas de calcularCobertura (packages/engine).
// Plan 2.4: «S3 entrega a S1 los tramos confirmados junto al original».
// RN21: una entrega cuenta desde su fecha y hora; si solo se sabe el día, desde la jornada siguiente
// (control.dateOnlyReceiptRule = "next_workday"). Una promesa no es inventario físico: estas
// entregas van como proyección, nunca como stock. Función pura.
import type { MaterialRequirement, WorksiteControl } from "@reagenda/db/contracts";
import type { Compromiso } from "./compromiso.ts";

// Mismo formato que EntradaCobertura.entregas de packages/engine/src/cobertura.ts.
export type Entrega = { disponibleDesde: string; cantidad: number };

export class ErrorEntregas extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorEntregas";
  }
}

// [R] Día hábil = lunes a viernes. El contrato no trae calendario de feriados.
function siguienteDiaHabil(fecha: string): string {
  const [a, m, d] = fecha.split("-").map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d));
  do dia.setUTCDate(dia.getUTCDate() + 1);
  while (dia.getUTCDay() === 0 || dia.getUTCDay() === 6);
  return dia.toISOString().slice(0, 10);
}

export function entregasDelCompromiso(
  vigente: Compromiso | null,
  { requerimiento, control }: { requerimiento: MaterialRequirement; control: WorksiteControl },
): Entrega[] {
  // Sin compromiso vigente no hay proyección: S1 calcula solo con stock.
  if (!vigente) return [];
  if (vigente.status !== "confirmado") {
    throw new ErrorEntregas(`El compromiso ${vigente.eventId} está por aclarar: no se proyecta (RN10).`);
  }
  if (vigente.workId !== requerimiento.workId || vigente.workId !== control.workId) {
    throw new ErrorEntregas(`El compromiso ${vigente.eventId} es de otra obra.`);
  }
  if (vigente.materialId !== requerimiento.materialId) {
    throw new ErrorEntregas(`El compromiso ${vigente.eventId} es de ${vigente.materialId}, no de ${requerimiento.materialId}.`);
  }
  if (control.dateOnlyReceiptRule !== "next_workday") {
    throw new ErrorEntregas(`Regla de recepción sin hora no soportada: ${String(control.dateOnlyReceiptRule)}.`);
  }
  return vigente.tranches.map((t) => {
    if (t.unit !== requerimiento.unit) {
      throw new ErrorEntregas(`El tramo viene en ${t.unit} y el requerimiento en ${requerimiento.unit}.`);
    }
    return {
      disponibleDesde: t.time ? `${t.date}T${t.time}` : `${siguienteDiaHabil(t.date)}T00:00`,
      cantidad: t.quantity,
    };
  });
}
