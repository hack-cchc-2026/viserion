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

export type AlternativePlanMove = {
  assignmentId: string;
  sourceAssignmentId: string;
  frontId: string;
  crewId: string;
  activityId: string;
  requirementId: string;
  materialId: string;
  unit: string;
  date: string;
  startTime: string;
  endTime: string;
  plannedQuantity: number;
};

export type AlternativePlanSearchResult = {
  options: Array<{ optionId: string; moves: AlternativePlanMove[]; eligible: boolean; reasons: string[]; materialDemand: Array<{ materialId: string; unit: string; quantity: number }> }>;
  evaluatedCombinations: number;
  truncated: boolean;
};

export type AlternativePlanOption = AlternativePlanSearchResult["options"][number];

export type AlternativePlanMetrics = {
  recoveredWork: { quantity: number; unit: string };
  idleLaborHours: { baseline: number | null; option: number | null; recovered: number | null };
  delayDays: { baseline: number | null; option: number | null; reason: string };
  materialDemand: Array<{ materialId: string; unit: string; baseline: number; option: number; availableStock: number | null }>;
};

export type AlternativePlanComparison = {
  baseline: { recoveredWork: { quantity: number; unit: string }; idleLaborHours: number | null; delayDays: number | null; materialDemand: Array<{ materialId: string; unit: string; quantity: number; availableStock: number | null }> };
  options: Array<{ optionId: string; metrics: AlternativePlanMetrics }>;
  bestOptionId: string | null;
  requiresTerrainPriority: boolean;
  reasons: string[];
};

function overlaps(left: WorkAssignment, right: WorkAssignment): boolean {
  return left.date === right.date &&
    left.startTime < right.endTime && right.startTime < left.endTime;
}

/** Búsqueda acotada y reproducible de movimientos completos o parciales de los bloques afectados. */
export function searchAlternativePlans(
  snapshot: WorksiteSnapshot,
  evaluation: ReadinessEvaluation,
  { maxCombinations = 256 }: { maxCombinations?: number } = {},
): AlternativePlanSearchResult {
  const shortages = evaluation.shortages.filter((block) => block.shortageQuantity > 0);
  if (snapshot.control.agentPaused || snapshot.workId !== evaluation.workId || snapshot.revision !== evaluation.revision || shortages.length === 0) {
    return { options: [], evaluatedCombinations: 0, truncated: false };
  }
  const affected = snapshot.plan.filter((assignment) => assignment.workItemId === evaluation.workItemId && shortages.some((block) => block.assignmentId === assignment.assignmentId));
  const templates = snapshot.candidateActivities.filter((candidate) => candidate.workId === snapshot.workId && candidate.workItemId === evaluation.workItemId);
  if (affected.length !== shortages.length || templates.length === 0) return { options: [], evaluatedCombinations: 0, truncated: false };

  const choices = affected.map((source) => [null, ...templates]);
  const options: AlternativePlanSearchResult["options"] = [];
  const selected: Array<{ source: WorkAssignment; candidate: WorkAssignment }> = [];
  let evaluatedCombinations = 0;
  let truncated = false;

  const visit = (index: number) => {
    if (truncated) return;
    if (index < affected.length) {
      for (const candidate of choices[index] ?? []) {
        if (candidate) selected.push({ source: affected[index]!, candidate });
        visit(index + 1);
        if (candidate) selected.pop();
        if (truncated) return;
      }
      return;
    }
    if (selected.length === 0) return;
    if (evaluatedCombinations >= maxCombinations) { truncated = true; return; }
    evaluatedCombinations += 1;
    const moves: AlternativePlanMove[] = selected.map(({ source, candidate }) => ({
      assignmentId: source.assignmentId,
      sourceAssignmentId: source.assignmentId,
      frontId: candidate.frontId,
      crewId: candidate.crewId,
      activityId: candidate.activityId,
      requirementId: candidate.requirementId,
      materialId: snapshot.requirements.find((requirement) => requirement.requirementId === candidate.requirementId)?.materialId ?? "",
      unit: snapshot.requirements.find((requirement) => requirement.requirementId === candidate.requirementId)?.unit ?? "",
      date: source.date,
      startTime: source.startTime,
      endTime: source.endTime,
      plannedQuantity: candidate.plannedQuantity,
    }));
    const reasons: string[] = [];
    const moveIds = new Set(moves.map((move) => move.assignmentId));
    for (const [index, move] of moves.entries()) {
      const pair = selected[index]!;
      const front = snapshot.fronts.find((item) => item.workId === snapshot.workId && item.frontId === move.frontId);
      const requirement = snapshot.requirements.find((item) => item.workId === snapshot.workId && item.requirementId === move.requirementId && item.workItemId === evaluation.workItemId);
      const crew = snapshot.crews.find((item) => item.workId === snapshot.workId && item.crewId === move.crewId);
      if (!front || !requirement || requirement.suppliedBy !== "constructora") reasons.push(`Falta evidencia compatible de frente o requerimiento para ${move.assignmentId}.`);
      if (!crew || !crew.available || !Number.isFinite(crew.headcount) || crew.headcount <= 0 || !crew.specialties.includes(pair.candidate.specialty) || !pair.candidate.skilled || !pair.candidate.available) reasons.push(`La cuadrilla ${move.crewId} no está disponible o habilitada para ${move.assignmentId}.`);
      if (pair.candidate.predecessors.length > 0) reasons.push(`Faltan predecesoras para ${move.assignmentId}.`);
      if (pair.candidate.restrictions.length > 0) reasons.push(...pair.candidate.restrictions);
      if (front?.released !== true || pair.candidate.released !== true) reasons.push(`El frente ${move.frontId} no tiene liberación verificada.`);
      const target: WorkAssignment = { ...pair.source, frontId: move.frontId, crewId: move.crewId, activityId: move.activityId, requirementId: move.requirementId };
      if (snapshot.plan.some((assignment) => assignment.workId === snapshot.workId && !moveIds.has(assignment.assignmentId) && assignment.crewId === move.crewId && overlaps(target, assignment))) {
        reasons.push(`La cuadrilla ${move.crewId} se traslapa con otro bloque vigente.`);
      }
      if (moves.slice(0, index).some((prior) => prior.crewId === move.crewId && overlaps(target, { ...pair.source, crewId: prior.crewId, date: prior.date, startTime: prior.startTime, endTime: prior.endTime }))) {
        reasons.push(`Los movimientos propuestos se traslapan en la cuadrilla ${move.crewId}.`);
      }
    }

    const groupedDemand = new Map<string, { materialId: string; unit: string; quantity: number }>();
    for (const move of moves) {
      const requirement = snapshot.requirements.find((item) => item.requirementId === move.requirementId);
      if (!requirement) continue;
      const key = `${requirement.materialId}\u0000${requirement.unit}`;
      const current = groupedDemand.get(key) ?? { materialId: requirement.materialId, unit: requirement.unit, quantity: 0 };
      current.quantity += move.plannedQuantity * requirement.consumptionPerUnit;
      groupedDemand.set(key, current);
    }
    const materialDemand = [...groupedDemand.values()];
    for (const demand of materialDemand) {
      const stock = snapshot.inventory.find((item) => item.workId === snapshot.workId && item.materialId === demand.materialId && item.unit === demand.unit);
      if (stock?.onHand == null) reasons.push(`Bodega debe confirmar el stock de ${demand.materialId}.`);
      else {
        const protectedReservations = stock.reserved.filter((reservation) => !moveIds.has(reservation.assignmentId)).reduce((sum, reservation) => sum + reservation.quantity, 0);
        const free = stock.onHand - protectedReservations;
        if (free < demand.quantity) reasons.push(`Stock libre insuficiente de ${demand.materialId}: se requieren ${demand.quantity} y hay ${free}.`);
      }
    }
    const key = moves.map((move) => `${move.assignmentId}:${move.frontId}:${move.crewId}:${move.activityId}`).sort().join("|");
    options.push({ optionId: `ALT-${evaluation.workItemId}-${key}`, moves, eligible: reasons.length === 0, reasons: [...new Set(reasons)], materialDemand });
  };
  visit(0);
  return { options, evaluatedCombinations, truncated };
}

/** Compara solo opciones factibles y deja desconocidas las métricas sin una fuente suficiente. */
export function compareAlternativePlans(
  snapshot: WorksiteSnapshot,
  evaluation: ReadinessEvaluation,
  search: AlternativePlanSearchResult,
): AlternativePlanComparison {
  const item = snapshot.workItems.find((workItem) => workItem.workItemId === evaluation.workItemId);
  const affected = snapshot.plan.filter((assignment) => evaluation.shortages.some((shortage) => shortage.assignmentId === assignment.assignmentId && shortage.shortageQuantity > 0));
  const sourceRequirements = new Map(snapshot.requirements.map((requirement) => [requirement.requirementId, requirement]));
  const baselineDemand = new Map<string, { materialId: string; unit: string; quantity: number }>();
  for (const assignment of affected) {
    const requirement = sourceRequirements.get(assignment.requirementId);
    if (!requirement) continue;
    const key = `${requirement.materialId}\u0000${requirement.unit}`;
    const value = baselineDemand.get(key) ?? { materialId: requirement.materialId, unit: requirement.unit, quantity: 0 };
    value.quantity += assignment.plannedQuantity * requirement.consumptionPerUnit;
    baselineDemand.set(key, value);
  }
  const baselineIdle = laborHours(affected, snapshot);
  const baseline = {
    recoveredWork: { quantity: 0, unit: item?.unit ?? "" },
    idleLaborHours: baselineIdle,
    delayDays: null,
    materialDemand: [...baselineDemand.values()].map((demand) => ({
      ...demand,
      availableStock: freeStock(snapshot, demand.materialId, demand.unit, new Set(affected.map((assignment) => assignment.assignmentId))),
    })),
  };
  const feasible = search.options.filter((option) => option.eligible);
  const options = feasible.map((option) => {
    const moved = new Set(option.moves.map((move) => move.assignmentId));
    const remaining = affected.filter((assignment) => !moved.has(assignment.assignmentId));
    const idleOption = laborHours(remaining, snapshot);
    const baselineByMaterial = new Map(baseline.materialDemand.map((demand) => [`${demand.materialId}\u0000${demand.unit}`, demand]));
    const demandByMaterial = new Map(option.materialDemand.map((demand) => [`${demand.materialId}\u0000${demand.unit}`, demand]));
    const keys = new Set([...baselineByMaterial.keys(), ...demandByMaterial.keys()]);
    const materialDemand = [...keys].map((key) => {
      const old = baselineByMaterial.get(key);
      const next = demandByMaterial.get(key);
      const selected = old ?? next!;
      return { materialId: selected.materialId, unit: selected.unit, baseline: old?.quantity ?? 0, option: next?.quantity ?? 0, availableStock: freeStock(snapshot, selected.materialId, selected.unit, new Set(option.moves.map((move) => move.assignmentId))) };
    });
    return {
      optionId: option.optionId,
      metrics: {
        recoveredWork: { quantity: option.moves.reduce((sum, move) => sum + (snapshot.plan.find((assignment) => assignment.assignmentId === move.sourceAssignmentId)?.plannedQuantity ?? 0), 0), unit: item?.unit ?? "" },
        idleLaborHours: { baseline: baselineIdle, option: idleOption, recovered: baselineIdle !== null && idleOption !== null ? baselineIdle - idleOption : null },
        delayDays: { baseline: null, option: null, reason: "La obra no registra una fecha objetivo del hito para calcular atraso." },
        materialDemand,
      },
    };
  });
  const dominates = (left: AlternativePlanMetrics, right: AlternativePlanMetrics) => {
    if (left.recoveredWork.unit !== right.recoveredWork.unit || left.recoveredWork.quantity < right.recoveredWork.quantity) return false;
    if (left.idleLaborHours.option === null || right.idleLaborHours.option === null || left.idleLaborHours.option > right.idleLaborHours.option) return false;
    const leftByMaterial = new Map(left.materialDemand.map((demand) => [`${demand.materialId}\u0000${demand.unit}`, demand.option]));
    const rightByMaterial = new Map(right.materialDemand.map((demand) => [`${demand.materialId}\u0000${demand.unit}`, demand.option]));
    if ([...new Set([...leftByMaterial.keys(), ...rightByMaterial.keys()])].some((key) => (leftByMaterial.get(key) ?? 0) > (rightByMaterial.get(key) ?? 0))) return false;
    return left.recoveredWork.quantity > right.recoveredWork.quantity || left.idleLaborHours.option < right.idleLaborHours.option || [...leftByMaterial.keys()].some((key) => (leftByMaterial.get(key) ?? 0) < (rightByMaterial.get(key) ?? 0));
  };
  const winners = options.filter((candidate) => options.every((other) => other === candidate || dominates(candidate.metrics, other.metrics)));
  const requiresTerrainPriority = options.length > 1 && winners.length !== 1;
  return {
    baseline,
    options,
    bestOptionId: winners.length === 1 ? winners[0]?.optionId ?? null : options.length === 1 ? options[0]?.optionId ?? null : null,
    requiresTerrainPriority,
    reasons: [
      ...(search.truncated ? ["La búsqueda fue truncada y tiene combinaciones por continuar."] : []),
      ...(options.some((option) => option.metrics.delayDays.option === null) ? ["El atraso queda desconocido porque falta una fecha objetivo del hito."] : []),
      ...(requiresTerrainPriority ? ["Las opciones factibles tienen métricas incompletas o disyuntivas; terreno debe indicar prioridad."] : []),
    ],
  };
}

function freeStock(snapshot: WorksiteSnapshot, materialId: string, unit: string, released: ReadonlySet<string>): number | null {
  const inventory = snapshot.inventory.find((item) => item.workId === snapshot.workId && item.materialId === materialId && item.unit === unit);
  if (inventory?.onHand == null) return null;
  const protectedReservations = inventory.reserved.filter((reservation) => !released.has(reservation.assignmentId)).reduce((total, reservation) => total + reservation.quantity, 0);
  return Math.max(0, inventory.onHand - protectedReservations);
}

function laborHours(assignments: readonly WorkAssignment[], snapshot: WorksiteSnapshot): number | null {
  let total = 0;
  for (const assignment of assignments) {
    const crew = snapshot.crews.find((item) => item.workId === snapshot.workId && item.crewId === assignment.crewId);
    const [startHour, startMinute] = assignment.startTime.split(":").map(Number);
    const [endHour, endMinute] = assignment.endTime.split(":").map(Number);
    if (!crew || !Number.isFinite(crew.headcount) || crew.headcount <= 0 || !Number.isFinite(startHour) || !Number.isFinite(endHour)) return null;
    total += ((endHour * 60 + endMinute) - (startHour * 60 + startMinute)) / 60 * crew.headcount;
  }
  return total;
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
  const crews = findAffectedCrews(snapshot, proposal);
  return crews.length === 1 ? crews[0] : undefined;
}

export function findAffectedCrews(snapshot: WorksiteSnapshot, proposal: AlternativeProposal) {
  if (proposal.moves?.length) {
    const ids = [...new Set(proposal.moves.map((move) => move.crewId))];
    const assignments = new Set(snapshot.plan.filter((block) => block.workId === snapshot.workId && block.workItemId === proposal.workItemId).map((block) => block.assignmentId));
    if (proposal.moves.length !== proposal.affectedAssignments.length ||
        new Set(proposal.moves.map((move) => move.assignmentId)).size !== proposal.moves.length ||
        proposal.moves.some((move) => !proposal.affectedAssignments.includes(move.assignmentId) || !assignments.has(move.assignmentId))) return [];
    const crews = ids.map((crewId) => snapshot.crews.find((crew) => crew.workId === snapshot.workId && crew.crewId === crewId)).filter((crew) => crew !== undefined);
    return crews.length === ids.length ? crews : [];
  }
  const blocks = snapshot.plan.filter((block) =>
    block.workId === snapshot.workId && block.workItemId === proposal.workItemId &&
    proposal.affectedAssignments.includes(block.assignmentId)
  );
  const crewId = blocks[0]?.crewId;
  if (!crewId || blocks.length !== proposal.affectedAssignments.length) return [];
  const ids = [...new Set(blocks.map((block) => block.crewId))];
  const crews = ids.map((id) => snapshot.crews.find((crew) => crew.workId === snapshot.workId && crew.crewId === id)).filter((crew) => crew !== undefined);
  return crews.length === ids.length ? crews : [];
}

/** Revalida que la opción persistida siga siendo exactamente una combinación factible. */
export function findCurrentAlternativeOption(
  snapshot: WorksiteSnapshot,
  evaluation: ReadinessEvaluation,
  proposal: AlternativeProposal,
): AlternativePlanOption | undefined {
  if (!proposal.optionId || !proposal.moves?.length) return undefined;
  const option = searchAlternativePlans(snapshot, evaluation).options.find((candidate) => candidate.optionId === proposal.optionId && candidate.eligible);
  if (!option || option.moves.length !== proposal.moves.length) return undefined;
  type MoveShape = Pick<AlternativePlanMove, "assignmentId" | "frontId" | "crewId" | "activityId" | "requirementId" | "materialId" | "unit" | "plannedQuantity">;
  const normalize = (moves: MoveShape[]) => moves.map(({ assignmentId, frontId, crewId, activityId, requirementId, materialId, unit, plannedQuantity }) =>
    ({ assignmentId, frontId, crewId, activityId, requirementId, materialId, unit, plannedQuantity })).sort((a, b) => a.assignmentId.localeCompare(b.assignmentId));
  return JSON.stringify(normalize(option.moves)) === JSON.stringify(normalize(proposal.moves)) ? option : undefined;
}
