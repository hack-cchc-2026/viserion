import obraCargada from "./mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import faltantePorBloque from "./mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import respuestaInterpretada from "./mocks/caso-cero-ptab/03-respuesta-interpretada.json" with { type: "json" };
import propuesta from "./mocks/caso-cero-ptab/04-propuesta.json" with { type: "json" };
import decision from "./mocks/caso-cero-ptab/05-decision.json" with { type: "json" };
import eventoRegistro from "./mocks/caso-cero-ptab/06-evento-registro.json" with { type: "json" };
import type {
  AlternativeProposal,
  AuditLogResponse,
  CONTRACT_VERSION,
  DecisionRecord,
  DeliveryCommitment,
  ReadinessEvaluation,
  WorksiteSnapshot,
} from "./v1.1";

export * from "./v1.1.ts";

export interface DecisionSequence {
  contractVersion: typeof CONTRACT_VERSION;
  workId: string;
  workItemId: string;
  decisions: DecisionRecord[];
}

export const casoCeroMocks = {
  obraCargada: obraCargada as WorksiteSnapshot,
  faltantePorBloque: faltantePorBloque as ReadinessEvaluation,
  respuestaInterpretada: respuestaInterpretada as DeliveryCommitment,
  propuesta: propuesta as AlternativeProposal,
  decision: decision as DecisionSequence,
  eventoRegistro: eventoRegistro as AuditLogResponse,
} as const;
