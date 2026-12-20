import type { BlockShortage, ConcurrentDemand } from "../../db/src/contracts/v1.1";
import type { EntradaCobertura } from "./entrada-cobertura";

/** Acumulador interno: cada bloque devuelve una nueva versión de este estado. */
export interface EstadoCobertura {
  readonly stock: number;
  readonly proyectado: number;
  readonly entregasPendientes: EntradaCobertura["entregas"];
  readonly bloques: BlockShortage[];
  readonly demandasSimultaneas: ConcurrentDemand[];
}
