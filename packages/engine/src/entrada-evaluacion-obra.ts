import type { WorksiteSnapshot } from "../../db/src/contracts/v1.1";
import type { EntradaCobertura } from "./entrada-cobertura";

export interface EntradaEvaluacionObra {
  readonly obra: WorksiteSnapshot;
  /** Tramos confirmados y normalizados por requirementId; nunca son stock físico. */
  readonly entregasPorRequerimiento: Readonly<Record<string, EntradaCobertura["entregas"]>>;
}
