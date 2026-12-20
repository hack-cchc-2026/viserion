import type { PrismaClient } from "@reagenda/db";
import type { AlternativeProposal, MaterialRequirement, ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import { evaluarObra } from "@reagenda/engine/evaluar-obra";
import type { Compromiso } from "../compromiso.ts";
import { entregasDelCompromiso, type Entrega } from "../entregas.ts";
import { compromisosDeLinea } from "../persistencia.ts";
import { compromisoVigente } from "../vigencia.ts";
import { sumarMinutos } from "./reloj.ts";

export type LineSupply = { lineId: string; requirement: MaterialRequirement; commitment: Compromiso | null };

export const currentSupply = async (db: PrismaClient, snapshot: WorksiteSnapshot): Promise<LineSupply[]> => {
  const supply: LineSupply[] = [];
  for (const line of snapshot.purchaseOrderLines) {
    if (!line.lineId || line.allocations.length === 0) continue;
    const commitment = compromisoVigente(await compromisosDeLinea(db, snapshot.workId, line.lineId));
    const allocationTotal = line.allocations.reduce((total, allocation) => total + allocation.quantity, 0);
    if (allocationTotal <= 0) continue;
    for (const allocation of line.allocations) {
      const requirement = snapshot.requirements.find((item) => item.requirementId === allocation.requirementId);
      if (!requirement || allocation.quantity <= 0) continue;
      const commitmentAsignado = commitment ? {
        ...commitment,
        tranches: commitment.tranches.map((tranche) => ({ ...tranche, quantity: tranche.quantity * allocation.quantity / allocationTotal })),
      } : null;
      supply.push({ lineId: line.lineId, requirement, commitment: commitmentAsignado });
    }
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
              [requirement.requirementId]: [
                ...(byRequirement[requirement.requirementId] ?? []),
                ...entregasDelCompromiso(commitment, { requerimiento: requirement, control: snapshot.control }),
              ],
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
  const evaluations = evaluateWithSupply(snapshot, await currentSupply(db, snapshot));
  return (
    evaluations.find(
      (evaluation) =>
        evaluation.workItemId === proposal.workItemId &&
        evaluation.shortages.some((block) => proposal.affectedAssignments.includes(block.assignmentId)),
    ) ?? null
  );
};
