import type { AlternativeProposal, DecisionRecord, WorksiteSnapshot } from "../contracts/v1.1";
import type { PrismaClient } from "../generated/prisma/client";

class ConformityConflict extends Error {}

export async function persistConformityProgress(
  db: Pick<PrismaClient, "$transaction">,
  { snapshot, proposal, decision }: { snapshot: WorksiteSnapshot; proposal: AlternativeProposal; decision: DecisionRecord },
): Promise<"guardada" | "conflicto"> {
  if (decision.action !== "confirmar_cuadrilla" || decision.proposalId !== proposal.proposalId ||
      decision.workId !== snapshot.workId || decision.resultingPlanVersion !== snapshot.planVersion) return "conflicto";
  const requiredCrewIds = proposal.moves?.map((move) => move.crewId) ?? snapshot.plan
    .filter((block) => proposal.affectedAssignments.includes(block.assignmentId)).map((block) => block.crewId);
  const ownerIds = [...new Set(requiredCrewIds.flatMap((crewId) => {
    const owner = snapshot.crews.find((crew) => crew.workId === snapshot.workId && crew.crewId === crewId)?.ownerActorId;
    return owner ? [owner] : [];
  }))];
  if (!ownerIds.includes(decision.actorId)) return "conflicto";
  try {
    await db.$transaction(async (tx) => {
      const work = await tx.work.findUnique({ where: { workId: snapshot.workId }, select: { revision: true, planVersion: true, agentPaused: true } });
      const proposalRow = await tx.alternativeProposalRecord.findUnique({ where: { proposalId: proposal.proposalId }, select: { status: true, revision: true, workId: true } });
      const approval = await tx.decisionEventRecord.findFirst({ where: { workId: snapshot.workId, proposalId: proposal.proposalId, action: "aprobar", role: "site_manager", revision: proposal.revision } });
      const alreadyAnswered = await tx.decisionEventRecord.findFirst({ where: { workId: snapshot.workId, proposalId: proposal.proposalId, actorId: decision.actorId, action: { in: ["confirmar_cuadrilla", "declinar_cuadrilla"] } } });
      if (!work || work.agentPaused || work.revision !== proposal.revision || work.planVersion !== decision.resultingPlanVersion ||
          proposalRow?.status !== "espera_conformidad" || proposalRow.revision !== proposal.revision || proposalRow.workId !== snapshot.workId ||
          !approval || alreadyAnswered) throw new ConformityConflict();
      const { contractVersion: _contractVersion, evidence: detail, ...fields } = decision;
      const record = { ...fields, evidenceJson: JSON.stringify(detail) };
      await tx.decisionEventRecord.create({ data: record });
      await tx.auditEventRecord.create({ data: { ...record, category: "decision", summary: "Una empresa confirmó su parte de la opción; el plan espera las demás conformidades." } });
    });
  } catch (error) {
    if (error instanceof ConformityConflict) return "conflicto";
    throw error;
  }
  return "guardada";
}

/** Guarda el resultado de S4 a partir de la identidad y los datos verificados por el servidor. */
export async function persistConfirmedConformity(
  db: Pick<PrismaClient, "$transaction">,
  { snapshot, proposal, decision }: {
    snapshot: WorksiteSnapshot;
    proposal: AlternativeProposal;
    decision: DecisionRecord;
  },
): Promise<"aplicada" | "conflicto"> {
  const { workId, planVersion, revision, evidence } = snapshot;
  const { proposalId, workItemId, affectedAssignments, recommendedFrontId } = proposal;
  const previousVersion = planVersion - 1;
  const blocks = snapshot.plan.filter((block) =>
    block.workId === workId && block.workItemId === workItemId &&
    affectedAssignments.includes(block.assignmentId) && (proposal.moves?.length ? true : block.frontId === recommendedFrontId)
  );
  if (proposal.status !== "aplicada" || decision.action !== "confirmar_cuadrilla" ||
      proposal.workId !== workId || decision.workId !== workId ||
      decision.proposalId !== proposalId || decision.workItemId !== workItemId ||
      decision.revision !== proposal.revision || revision !== proposal.revision + 1 ||
      decision.resultingPlanVersion !== planVersion || (!recommendedFrontId && !(proposal.optionId && proposal.moves?.length)) ||
      blocks.length === 0 || blocks.length !== affectedAssignments.length) {
    return "conflicto";
  }

  try {
    await db.$transaction(async (tx) => {
      // La primera escritura reclama justo esta propuesta. Un perdedor no toca el plan.
      const claimed = await tx.alternativeProposalRecord.updateMany({
        where: { proposalId, workId, workItemId, revision: proposal.revision,
          recommendedFrontId, status: "espera_conformidad" },
        data: { status: "aplicada" },
      });
      if (claimed.count !== 1) throw new ConformityConflict();

      const approval = await tx.decisionEventRecord.findFirst({
        where: { workId, workItemId, proposalId, revision: proposal.revision,
          resultingPlanVersion: previousVersion, role: "site_manager", action: "aprobar" },
        select: { eventId: true },
      });
      if (!approval) throw new ConformityConflict();

      const requiredCrewIds = proposal.moves?.map((move) => move.crewId) ?? blocks.map((block) => block.crewId);
      const requiredOwners = [...new Set(requiredCrewIds.flatMap((crewId) => {
        const owner = snapshot.crews.find((crew) => crew.workId === workId && crew.crewId === crewId)?.ownerActorId;
        return owner ? [owner] : [];
      }))];
      for (const ownerId of requiredOwners) {
        if (ownerId === decision.actorId) continue;
        const confirmation = await tx.decisionEventRecord.findFirst({ where: {
          workId, workItemId, proposalId, revision: proposal.revision,
          actorId: ownerId, role: "subcontractor", action: "confirmar_cuadrilla",
        }, select: { eventId: true } });
        if (!confirmation) throw new ConformityConflict();
      }

      const advanced = await tx.work.updateMany({
        where: { workId, revision: proposal.revision, planVersion: previousVersion, agentPaused: false },
        data: {
          planVersion, revision, source: evidence.source, sourceRecordId: evidence.sourceRecordId,
          observedAt: evidence.observedAt, receivedAt: evidence.receivedAt, reportedBy: evidence.reportedBy,
          verificationStatus: evidence.verificationStatus, validUntil: evidence.validUntil ?? null,
        },
      });
      if (advanced.count !== 1) throw new ConformityConflict();

      for (const block of blocks) {
        const updated = await tx.workAssignment.updateMany({
          where: { workId, workItemId, assignmentId: block.assignmentId, isCandidate: false },
          data: {
            activityId: block.activityId, frontId: block.frontId, crewId: block.crewId, requirementId: block.requirementId,
            specialty: block.specialty, plannedQuantity: block.plannedQuantity, released: block.released,
            skilled: block.skilled, available: block.available,
            predecessorsJson: JSON.stringify(block.predecessors), restrictionsJson: JSON.stringify(block.restrictions),
          },
        });
        if (updated.count !== 1) throw new ConformityConflict();
      }
      await tx.workAssignment.updateMany({ where: { workId, isCandidate: false }, data: { planVersion } });
      for (const stock of snapshot.inventory) {
        if (stock.workId !== workId) continue;
        await tx.inventoryRecord.update({
          where: { workId_materialId: { workId, materialId: stock.materialId } },
          data: { reservedJson: JSON.stringify(stock.reserved) },
        });
      }

      const { contractVersion: _contractVersion, evidence: detail, ...fields } = decision;
      const record = { ...fields, evidenceJson: JSON.stringify(detail) };
      await tx.decisionEventRecord.create({ data: record });
      await tx.auditEventRecord.create({
        data: { ...record, category: "plan", summary: `Conformidad de la cuadrilla. Plan versión ${planVersion}.` },
      });
    });
  } catch (error) {
    if (error instanceof ConformityConflict) return "conflicto";
    throw error;
  }
  return "aplicada";
}

/**
 * Guarda la declinación de la cuadrilla (add-live-multiuser-chat 3.1). Revisión de Oscar para Nico:
 * `respondToConformity` ya devolvía `declinada`, pero nadie la persistía. En una sola transacción
 * cierra la propuesta como `rechazada`, registra la decisión con su motivo y su traza. El plan no cambia.
 */
export async function persistDeclinedConformity(
  db: Pick<PrismaClient, "$transaction">,
  { snapshot, proposal, decision }: {
    snapshot: WorksiteSnapshot;
    proposal: AlternativeProposal;
    decision: DecisionRecord;
  },
): Promise<"declinada" | "conflicto"> {
  const { workId, planVersion } = snapshot;
  const { proposalId, workItemId } = proposal;
  if (proposal.status !== "rechazada" || decision.action !== "declinar_cuadrilla" ||
      decision.workId !== workId || decision.proposalId !== proposalId ||
      decision.workItemId !== workItemId || decision.resultingPlanVersion !== planVersion) {
    return "conflicto";
  }
  try {
    await db.$transaction(async (tx) => {
      const work = await tx.work.findUnique({ where: { workId }, select: { agentPaused: true, revision: true, planVersion: true } });
      if (!work || work.agentPaused || work.revision !== proposal.revision || work.planVersion !== planVersion) throw new ConformityConflict();
      const claimed = await tx.alternativeProposalRecord.updateMany({
        where: { proposalId, workId, workItemId, revision: proposal.revision, status: "espera_conformidad" },
        data: { status: "rechazada" },
      });
      if (claimed.count !== 1) throw new ConformityConflict();
      const { contractVersion: _contractVersion, evidence: detail, ...fields } = decision;
      const record = { ...fields, evidenceJson: JSON.stringify(detail) };
      await tx.decisionEventRecord.create({ data: record });
      await tx.auditEventRecord.create({
        data: { ...record, category: "decision", summary: `El subcontratista no puede tomar la propuesta. El plan sigue en la versión ${planVersion}.` },
      });
      const caseId = `CASO-${workId}-${workItemId}`;
      const alternativeCase = await tx.alternativeCaseRecord.findUnique({ where: { caseId } });
      const blockers = alternativeCase?.blockersJson ? JSON.parse(alternativeCase.blockersJson) as unknown[] : [];
      await tx.alternativeCaseRecord.upsert({
        where: { caseId },
        create: {
          caseId,
          workId,
          workItemId,
          revision: proposal.revision,
          status: "abierto",
          blockersJson: JSON.stringify([...blockers, {
            kind: "cuadrilla_declino",
            proposalId,
            crewId: decision.actorId,
            reason: decision.reason,
            sourceActorId: decision.actorId,
            revision: proposal.revision,
          }]),
          presentedOptionIdsJson: "[]",
        },
        update: {
          revision: proposal.revision,
          blockersJson: JSON.stringify([...blockers, {
            kind: "cuadrilla_declino",
            proposalId,
            crewId: decision.actorId,
            reason: decision.reason,
            sourceActorId: decision.actorId,
            revision: proposal.revision,
          }]),
        },
      });
    });
  } catch (error) {
    if (error instanceof ConformityConflict) return "conflicto";
    throw error;
  }
  return "declinada";
}

