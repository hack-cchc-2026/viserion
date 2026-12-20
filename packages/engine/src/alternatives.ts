import type {
  AlternativeProposal,
  ReadinessEvaluation,
  WorkAssignment,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";

type AlternativeEvaluation = Pick<
  AlternativeProposal,
  "affectedAssignments" | "alternatives" | "recommendedFrontId" | "reasons"
>;

function overlaps(left: WorkAssignment, right: WorkAssignment): boolean {
  return left.date === right.date &&
    left.startTime < right.endTime && right.startTime < left.endTime;
}

/** Evalúa alternativas para los bloques afectados de una cuadrilla de P-TAB. */
export function evaluateAlternatives(
  snapshot: WorksiteSnapshot,
  evaluation: ReadinessEvaluation,
): AlternativeEvaluation {
  const result: AlternativeEvaluation = {
    affectedAssignments: [],
    alternatives: [],
    recommendedFrontId: null,
    reasons: [],
  };
  if (snapshot.control.agentPaused) {
    result.reasons.push("El agente está en pausa.");
    return result;
  }
  if (snapshot.workId !== evaluation.workId || snapshot.revision !== evaluation.revision) {
    result.reasons.push("La evaluación debe corresponder a la obra y revisión actuales.");
    return result;
  }
  if (evaluation.workItemId !== "P-TAB") {
    result.reasons.push("La búsqueda del caso cero solo cubre P-TAB.");
    return result;
  }
  if (evaluation.concurrentDemands?.length) {
    result.reasons.push("Terreno debe repartir el material entre las demandas simultáneas antes de proponer otro frente.");
    return result;
  }

  const shortages = evaluation.shortages.filter((block) => block.shortageQuantity > 0);
  const plan = snapshot.plan.filter((assignment) => assignment.workId === snapshot.workId);
  const affectedIds = new Set(shortages.map((block) => block.assignmentId));
  const blocks = plan.filter((assignment) =>
    assignment.workItemId === evaluation.workItemId && affectedIds.has(assignment.assignmentId)
  );
  if (!affectedIds.size) {
    result.reasons.push("La evaluación no muestra faltantes por bloque.");
    return result;
  }

  const crew = snapshot.crews.find((item) =>
    item.workId === snapshot.workId && item.crewId === blocks[0]?.crewId
  );
  if (blocks.length !== affectedIds.size || !crew || blocks.some((block) => block.crewId !== crew.crewId)) {
    result.reasons.push("Se requieren bloques vigentes de una misma cuadrilla.");
    return result;
  }
  result.affectedAssignments = blocks.map((block) => block.assignmentId);

  for (const candidate of snapshot.candidateActivities) {
    if (candidate.workId !== snapshot.workId || candidate.workItemId !== evaluation.workItemId) continue;
    const front = snapshot.fronts.find((item) =>
      item.workId === snapshot.workId && item.frontId === candidate.frontId
    );
    const requirement = snapshot.requirements.find((item) =>
      item.workId === snapshot.workId && item.workItemId === candidate.workItemId &&
      item.requirementId === candidate.requirementId
    );
    if (!front || !requirement) {
      result.reasons.push(`Falta evidencia de frente o material para ${candidate.assignmentId}.`);
      continue;
    }

    const stock = snapshot.inventory.find((item) =>
      item.workId === snapshot.workId && item.materialId === requirement.materialId &&
      item.unit === requirement.unit
    );
    // El contrato entrega las existencias netas de retiros, antes de reservas.
    const availableStock = stock?.onHand == null
      ? null
      : Math.max(0, stock.onHand - stock.reserved.reduce((total, item) => total + item.quantity, 0));
    const requiredMaterialTotal = candidate.plannedQuantity * requirement.consumptionPerUnit * blocks.length;
    const checks = {
      sameSpecialty: candidate.skilled && crew.specialties.includes(candidate.specialty) &&
        blocks.every((block) => block.specialty === candidate.specialty),
      freeMaterial: availableStock !== null && availableStock >= requiredMaterialTotal,
      predecessorsReady: candidate.predecessors.length === 0,
      frontReleased: front.released === false || candidate.released === false
        ? false
        : front.released === null || candidate.released === null ? null : true,
      crewAvailable: crew.available && candidate.available && candidate.crewId === crew.crewId &&
        blocks.every((block) => block.available && !plan.some((assignment) =>
          assignment.crewId === crew.crewId && !affectedIds.has(assignment.assignmentId) &&
          overlaps(block, assignment)
        )),
    };
    const reasons = [...candidate.restrictions];
    if (!checks.sameSpecialty) reasons.push("La cuadrilla no está habilitada para esta especialidad.");
    if (!checks.freeMaterial) {
      reasons.push(availableStock === null
        ? "Bodega debe confirmar el stock libre del material especificado."
        : `Stock libre insuficiente. Se requieren ${requiredMaterialTotal} y hay ${availableStock}.`);
    }
    if (!checks.predecessorsReady) reasons.push("Terreno debe confirmar las predecesoras.");
    if (checks.frontReleased === null) reasons.push("Terreno debe confirmar la liberación del frente.");
    if (checks.frontReleased === false) reasons.push("El frente está bloqueado.");
    if (!checks.crewAvailable) reasons.push("La cuadrilla no está disponible en todos los bloques.");
    const eligible = reasons.length === 0;
    if (eligible) reasons.push(`Cubre todos los bloques con ${requiredMaterialTotal} ${requirement.unit} del stock libre.`);

    result.alternatives.push({
      frontId: front.frontId,
      frontName: front.name,
      activityId: candidate.activityId,
      requirementId: requirement.requirementId,
      materialId: requirement.materialId,
      specialty: candidate.specialty,
      plannedQuantityPerBlock: candidate.plannedQuantity,
      requiredMaterialTotal,
      availableStock,
      eligible,
      checks,
      reasons,
    });
  }

  const eligible = result.alternatives.filter((candidate) => candidate.eligible);
  if (!eligible.length) {
    result.reasons.push("Ningún frente cubre los bloques afectados.");
    return result;
  }
  const lowestDemand = Math.min(...eligible.map((candidate) => candidate.requiredMaterialTotal));
  const preferred = eligible.filter((candidate) => candidate.requiredMaterialTotal === lowestDemand);
  const first = preferred[0];
  if (preferred.length === 1 && eligible.every((candidate) => candidate.requirementId === first.requirementId)) {
    result.recommendedFrontId = first.frontId;
  } else {
    result.reasons.push("Terreno debe elegir entre las alternativas viables.");
  }
  return result;
}

export function revalidateProposedFront(
  snapshot: WorksiteSnapshot,
  evaluation: ReadinessEvaluation,
  proposal: AlternativeProposal,
) {
  const current = evaluateAlternatives(snapshot, evaluation);
  if (current.affectedAssignments.length !== proposal.affectedAssignments.length ||
      !current.affectedAssignments.every((id) => proposal.affectedAssignments.includes(id))) {
    return undefined;
  }
  const proposed = proposal.alternatives.find((item) =>
    item.eligible && item.frontId === proposal.recommendedFrontId
  );
  return proposed && current.alternatives.find((item) =>
    item.eligible && item.frontId === proposed.frontId &&
    item.activityId === proposed.activityId && item.requirementId === proposed.requirementId &&
    item.materialId === proposed.materialId && item.specialty === proposed.specialty &&
    item.plannedQuantityPerBlock === proposed.plannedQuantityPerBlock &&
    item.requiredMaterialTotal === proposed.requiredMaterialTotal
  );
}

export function findAffectedCrew(snapshot: WorksiteSnapshot, proposal: AlternativeProposal) {
  const blocks = snapshot.plan.filter((block) =>
    block.workId === snapshot.workId && block.workItemId === proposal.workItemId &&
    proposal.affectedAssignments.includes(block.assignmentId)
  );
  const crewId = blocks[0]?.crewId;
  if (!crewId || blocks.length !== proposal.affectedAssignments.length ||
      blocks.some((block) => block.crewId !== crewId)) return undefined;
  return snapshot.crews.find((crew) => crew.workId === snapshot.workId && crew.crewId === crewId);
}
