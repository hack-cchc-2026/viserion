import type { WorksiteSnapshot } from "../contracts/v1.1";

const joinWithAnd = (items: string[]): string =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : (items[0] ?? "");

export const frontLabel = (snapshot: Pick<WorksiteSnapshot, "fronts">, frontId: string | null | undefined): string =>
  snapshot.fronts.find((front) => front.frontId === frontId)?.name.toLowerCase() ?? "otro frente";

export const blockLabels = (snapshot: Pick<WorksiteSnapshot, "plan">, assignmentIds: string[]): string =>
  joinWithAnd(
    assignmentIds.map(
      (assignmentId) => snapshot.plan.find((block) => block.assignmentId === assignmentId)?.aliasId ?? assignmentId,
    ),
  );

export const moveLabel = (
  snapshot: Pick<WorksiteSnapshot, "fronts" | "plan">,
  assignmentIds: string[],
  frontId: string | null | undefined,
): string =>
  frontId
    ? `mover ${blockLabels(snapshot, assignmentIds)} al ${frontLabel(snapshot, frontId)}`
    : `buscar otro frente para ${blockLabels(snapshot, assignmentIds)}`;

export const orderLabel = (lineId: string): string => lineId.replace(/-L\d+$/, "");
