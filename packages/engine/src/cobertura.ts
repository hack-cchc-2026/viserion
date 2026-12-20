import type { BlockShortage, MaterialRequirement, WorkAssignment } from "../../db/src/contracts/v1.1";
import type { EntradaCobertura } from "./entrada-cobertura";
import type { EstadoCobertura } from "./estado-cobertura";
import type { ResultadoCobertura } from "./resultado-cobertura";

export type { EntradaCobertura } from "./entrada-cobertura";
export type { ResultadoCobertura } from "./resultado-cobertura";

const cantidadValida = (cantidad: number): boolean => Number.isFinite(cantidad) && cantidad >= 0;
const fechaHora = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const inicioDe = (asignacion: WorkAssignment): string => `${asignacion.date}T${asignacion.startTime}`;

const validarEntrada = ({ asignaciones, requerimiento, stockLibre, entregas }: EntradaCobertura): void => {
  if (!cantidadValida(stockLibre) || !Number.isFinite(requerimiento.consumptionPerUnit) || requerimiento.consumptionPerUnit <= 0) {
    throw new Error("Stock o consumo desconocido o inválido");
  }
  if (entregas.some((entrega) => !cantidadValida(entrega.cantidad) || !fechaHora.test(entrega.disponibleDesde))) {
    throw new Error("Entrega inválida o sin fecha de disponibilidad normalizada");
  }
  const ids = asignaciones.map((asignacion) => asignacion.assignmentId);
  if (new Set(ids).size !== ids.length || asignaciones.some((asignacion) =>
    asignacion.workId !== requerimiento.workId ||
    asignacion.workItemId !== requerimiento.workItemId ||
    asignacion.requirementId !== requerimiento.requirementId ||
    !cantidadValida(asignacion.plannedQuantity) ||
    !fechaHora.test(inicioDe(asignacion))
  )) {
    throw new Error("Asignación incompatible o inválida");
  }
};

const agruparPorInicio = (asignaciones: readonly WorkAssignment[]): WorkAssignment[][] =>
  [...asignaciones]
    .sort((a, b) => inicioDe(a).localeCompare(inicioDe(b)) || a.assignmentId.localeCompare(b.assignmentId))
    .reduce<WorkAssignment[][]>((grupos, asignacion) => {
      const ultimo = grupos.at(-1);
      return ultimo && inicioDe(ultimo[0]) === inicioDe(asignacion)
        ? [...grupos.slice(0, -1), [...ultimo, asignacion]]
        : [...grupos, [asignacion]];
    }, []);

const cubrirAsignacion = (
  estado: EstadoCobertura,
  asignacion: WorkAssignment,
  requerimiento: MaterialRequirement,
): EstadoCobertura => {
  const requerido = asignacion.plannedQuantity * requerimiento.consumptionPerUnit;
  const fisico = Math.min(estado.stock, requerido);
  const promesa = Math.min(estado.proyectado, requerido - fisico);
  const bloque: BlockShortage = {
    assignmentId: asignacion.assignmentId,
    ...(asignacion.aliasId ? { aliasId: asignacion.aliasId } : {}),
    activityId: asignacion.activityId,
    frontId: asignacion.frontId,
    crewId: asignacion.crewId,
    date: asignacion.date,
    startTime: asignacion.startTime,
    endTime: asignacion.endTime,
    requirementId: asignacion.requirementId,
    materialId: requerimiento.materialId,
    unit: requerimiento.unit,
    requiredQuantity: requerido,
    coveredByStock: fisico,
    coveredByProjection: promesa,
    shortageQuantity: requerido - fisico - promesa,
  };
  return {
    ...estado,
    stock: estado.stock - fisico,
    proyectado: estado.proyectado - promesa,
    bloques: [...estado.bloques, bloque],
  };
};

const cubrirGrupo = (
  estado: EstadoCobertura,
  grupo: WorkAssignment[],
  requerimiento: MaterialRequirement,
): EstadoCobertura => {
  const inicio = inicioDe(grupo[0]);
  const recibidas = estado.entregasPendientes.filter((entrega) => entrega.disponibleDesde <= inicio);
  const disponibles: EstadoCobertura = {
    ...estado,
    proyectado: estado.proyectado + recibidas.reduce((total, entrega) => total + entrega.cantidad, 0),
    entregasPendientes: estado.entregasPendientes.filter((entrega) => entrega.disponibleDesde > inicio),
  };
  const requerido = grupo.reduce((total, asignacion) =>
    total + asignacion.plannedQuantity * requerimiento.consumptionPerUnit, 0);
  const disponible = disponibles.stock + disponibles.proyectado;

  if (grupo.length > 1 && disponible < requerido) {
    return {
      ...disponibles,
      stock: 0,
      proyectado: 0,
      demandasSimultaneas: [...disponibles.demandasSimultaneas, {
        requirementId: requerimiento.requirementId,
        materialId: requerimiento.materialId,
        unit: requerimiento.unit,
        date: grupo[0].date,
        startTime: grupo[0].startTime,
        assignmentIds: grupo.map((asignacion) => asignacion.assignmentId),
        requiredQuantity: requerido,
        availableQuantity: disponible,
        shortageQuantity: requerido - disponible,
        allocationStatus: "pendiente_terreno",
      }],
    };
  }
  return grupo.reduce((actual, asignacion) => cubrirAsignacion(actual, asignacion, requerimiento), disponibles);
};

/**
 * Distribuye stock libre y proyecciones al inicio de cada bloque sin modificar entradas.
 * Si dos cuadrillas compiten por material insuficiente, informa el déficit conjunto
 * y deja la asignación individual pendiente de una decisión de terreno.
 */
export const calcularCobertura = (entrada: EntradaCobertura): ResultadoCobertura => {
  validarEntrada(entrada);
  const inicial: EstadoCobertura = {
    stock: entrada.stockLibre,
    proyectado: 0,
    entregasPendientes: entrada.entregas,
    bloques: [],
    demandasSimultaneas: [],
  };
  const resultado = agruparPorInicio(entrada.asignaciones).reduce(
    (estado, grupo) => cubrirGrupo(estado, grupo, entrada.requerimiento), inicial,
  );
  return {
    bloques: resultado.bloques,
    demandasSimultaneas: resultado.demandasSimultaneas,
    faltanteTotal: resultado.bloques.reduce((total, bloque) => total + bloque.shortageQuantity, 0) +
      resultado.demandasSimultaneas.reduce((total, grupo) => total + grupo.shortageQuantity, 0),
  };
};
