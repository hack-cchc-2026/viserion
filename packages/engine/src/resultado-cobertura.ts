import type { BlockShortage, ConcurrentDemand } from "../../db/src/contracts/v1.1";

export interface ResultadoCobertura {
  readonly bloques: BlockShortage[];
  readonly demandasSimultaneas: ConcurrentDemand[];
  readonly faltanteTotal: number;
}
