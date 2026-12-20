import type { WorksiteSnapshot } from "../../db/src/contracts/v1.1";
import type { EntradaCobertura } from "./entrada-cobertura";
import type { AvisoRecepcionConfirmado } from "./aviso-recepcion-confirmado";

export interface EntradaEvaluacionObra {
  readonly obra: WorksiteSnapshot;
  /** Tramos confirmados y normalizados por requirementId; nunca son stock físico. */
  readonly entregasPorRequerimiento: Readonly<Record<string, EntradaCobertura["entregas"]>>;
  readonly avisosRecepcionConfirmados?: readonly AvisoRecepcionConfirmado[];
  /** Avance informado por S7, separado de la cobertura de materiales y del plan. */
  readonly progresoPorPartida?: Readonly<Record<string, { progress: number | null; deviation: number | null }>>;
}
