import type { MaterialRequirement, WorkAssignment } from "../../db/src/contracts/v1.1";

/** Entradas validadas para un único material y unidad de medida. */
export interface EntradaCobertura {
  readonly asignaciones: readonly WorkAssignment[];
  readonly requerimiento: MaterialRequirement;
  readonly stockLibre: number;
  readonly entregas: readonly { readonly disponibleDesde: string; readonly cantidad: number }[];
}
