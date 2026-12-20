import type { PrismaClient } from "@reagenda/db";
import type { AlternativeProposal, MaterialRequirement, ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import { evaluarObra } from "@reagenda/engine/evaluar-obra";
import type { Compromiso } from "../compromiso.ts";
import { entregasDelCompromiso, type Entrega } from "../entregas.ts";
import { compromisosDeLinea } from "../persistencia.ts";
import { compromisoVigente } from "../vigencia.ts";
import { evaluarLinea } from "./evaluacion.ts";
import { sumarMinutos } from "./reloj.ts";

export type LineSupply = { lineId: string; requirement: MaterialRequirement; commitment: Compromiso | null };

export const currentSupply = async (db: PrismaClient, snapshot: WorksiteSnapshot): Promise<LineSupply[]> => {
  const supply: LineSupply[] = [];
  for (const line of snapshot.purchaseOrderLines) {
    const requirement = snapshot.requirements.find((item) =>
      line.allocations.some((allocation) => allocation.requirementId === item.requirementId),
    );
    if (!line.lineId || !requirement) continue;
    const commitment = compromisoVigente(await compromisosDeLinea(db, snapshot.workId, line.lineId));
    supply.push({ lineId: line.lineId, requirement, commitment });
  }
  return supply;
};

export const evaluateWithSupply = (
  snapshot: WorksiteSnapshot,
  supply: LineSupply[],
  evaluation: Pick<Parameters<typeof evaluarObra>[0], "avisosRecepcionConfirmados" | "progresoPorPartida"> = {},
): ReadinessEvaluation[] =>
  evaluarObra({
    obra: snapshot,
    entregasPorRequerimiento: supply.reduce<Record<string, Entrega[]>>(
      (byRequirement, { requirement, commitment }) =>
        commitment
          ? {
              ...byRequirement,
              [requirement.requirementId]: entregasDelCompromiso(commitment, { requerimiento: requirement, control: snapshot.control }),
            }
          : byRequirement,
      {},
    ),
    ...evaluation,
  });

export const evaluateWorksite = async ({
  db,
  snapshot,
  avisosRecepcionConfirmados,
  progresoPorPartida,
}: {
  db: PrismaClient;
  snapshot: WorksiteSnapshot;
  avisosRecepcionConfirmados?: Parameters<typeof evaluarObra>[0]["avisosRecepcionConfirmados"];
  progresoPorPartida?: Parameters<typeof evaluarObra>[0]["progresoPorPartida"];
}): Promise<ReadinessEvaluation[]> =>
  evaluateWithSupply(snapshot, await currentSupply(db, snapshot), {
    avisosRecepcionConfirmados,
    progresoPorPartida,
  });

export const evaluatedAtOf = (snapshot: WorksiteSnapshot, commitment: Compromiso | null): string =>
  commitment ? sumarMinutos(commitment.evidence.receivedAt, 1) : snapshot.simulatedNow;

export const evaluateProposalBlocks = async (
  db: PrismaClient,
  snapshot: WorksiteSnapshot,
  proposal: AlternativeProposal,
): Promise<ReadinessEvaluation | null> => {
  const evaluations = (await currentSupply(db, snapshot)).flatMap(({ lineId, commitment }) => {
    const evaluation = evaluarLinea(snapshot, lineId, commitment, {
      revision: snapshot.revision,
      evaluatedAt: evaluatedAtOf(snapshot, commitment),
    });
    return evaluation ? [evaluation] : [];
  });
  return (
    evaluations.find(
      (evaluation) =>
        evaluation.workItemId === proposal.workItemId &&
        evaluation.shortages.some((block) => proposal.affectedAssignments.includes(block.assignmentId)),
    ) ?? null
  );
};
