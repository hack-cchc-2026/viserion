import type { BlockShortage, MaterialRequirement, WorkAssignment } from "../../db/src/contracts/v1.1";

/** Entrada ya validada para un material y una unidad de medida. */
export interface EntradaCobertura {
  asignaciones: WorkAssignment[];
  requerimiento: MaterialRequirement;
  stockLibre: number;
  entregas: Array<{ disponibleDesde: string; cantidad: number }>;
}

/**
 * Núcleo de asignación para bloques no simultáneos. Las fechas de disponibilidad
 * se normalizan antes de llamar: una promesa no es inventario físico.
 * No modifica las entradas ni decide prioridades para bloques simultáneos.
 */
export function calcularCobertura(entrada: EntradaCobertura): {
  bloques: BlockShortage[];
  faltanteTotal: number;
} {
  const { requerimiento, asignaciones, entregas } = entrada;
  const cantidadValida = (n: number) => Number.isFinite(n) && n >= 0;
  if (!cantidadValida(entrada.stockLibre) || !Number.isFinite(requerimiento.consumptionPerUnit) || requerimiento.consumptionPerUnit <= 0) {
    throw new Error("Stock o consumo desconocido o inválido");
  }
  const fechaHora = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  if (entregas.some((e) => !cantidadValida(e.cantidad) || !fechaHora.test(e.disponibleDesde))) {
    throw new Error("Entrega inválida o sin fecha de disponibilidad normalizada");
  }
  const ordenadas = [...asignaciones].sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
  const ids = new Set<string>();
  for (let i = 0; i < ordenadas.length; i++) {
    const a = ordenadas[i];
    const inicio = `${a.date}T${a.startTime}`;
    if (a.workId !== requerimiento.workId || a.workItemId !== requerimiento.workItemId || a.requirementId !== requerimiento.requirementId || !cantidadValida(a.plannedQuantity) || !fechaHora.test(inicio) || ids.has(a.assignmentId)) {
      throw new Error("Asignación incompatible o inválida");
    }
    if (i > 0 && inicio === `${ordenadas[i - 1].date}T${ordenadas[i - 1].startTime}`) {
      throw new Error("Demanda simultánea: reparto pendiente de terreno");
    }
    ids.add(a.assignmentId);
  }

  const pendientes = entregas.map((e) => ({ ...e })).sort((a, b) => a.disponibleDesde.localeCompare(b.disponibleDesde));
  let stock = entrada.stockLibre;
  let proyectado = 0;
  let siguiente = 0;
  const bloques = ordenadas.map((a): BlockShortage => {
    const inicio = `${a.date}T${a.startTime}`;
    while (siguiente < pendientes.length && pendientes[siguiente].disponibleDesde <= inicio) {
      proyectado += pendientes[siguiente++].cantidad;
    }
    const requerido = a.plannedQuantity * requerimiento.consumptionPerUnit;
    const fisico = Math.min(stock, requerido);
    stock -= fisico;
    const promesa = Math.min(proyectado, requerido - fisico);
    proyectado -= promesa;
    return {
      assignmentId: a.assignmentId, ...(a.aliasId ? { aliasId: a.aliasId } : {}),
      activityId: a.activityId, frontId: a.frontId, crewId: a.crewId,
      date: a.date, startTime: a.startTime, endTime: a.endTime,
      requirementId: a.requirementId, materialId: requerimiento.materialId,
      unit: requerimiento.unit, requiredQuantity: requerido,
      coveredByStock: fisico, coveredByProjection: promesa,
      shortageQuantity: requerido - fisico - promesa,
    };
  });
  return { bloques, faltanteTotal: bloques.reduce((total, b) => total + b.shortageQuantity, 0) };
}
