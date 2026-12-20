import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CONTRACT_VERSION,
  type ActorDirectoryEntry,
  type CanonicalRole,
  type Crew,
  type InventoryRecord,
  type MaterialRequirement,
  type OrderStatus,
  type PurchaseOrderLine,
  type Receipt,
  type SuppliedBy,
  type WorkAssignment,
  type WorkFront,
  type WorkItem,
  type WorksiteSnapshot,
} from "../contracts/v1.1";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CASO_CERO_CSV_DIR = path.resolve(
  __dirname,
  "../contracts/mocks/caso-cero-ptab/csv",
);

export const CASO_CERO_WORK_ID = "OBRA-CASO-CERO";
export const CASO_CERO_WORK_NAME = "Edificio Caso Cero (sintético)";
export const CASO_CERO_SIMULATED_NOW = "2026-12-20T08:00:00-03:00";

function parseCsvRows(csvContent: string): Array<Record<string, string>> {
  const lines = csvContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) return [];
  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(",");
    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = (values[idx] ?? "").trim();
    });
    return row;
  });
}

function readCsvFile(dir: string, filename: string) {
  const content = readFileSync(path.join(dir, filename), "utf8");
  return parseCsvRows(content);
}

function parseNullableBoolean(value: string): boolean | null {
  if (value === "") return null;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error(`Valor booleano inválido en CSV: "${value}"`);
}

function parseNullableNumber(value: string): number | null {
  if (value === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Valor numérico inválido en CSV: "${value}"`);
  }
  return parsed;
}

function parsePipeList(value: string): string[] {
  if (!value) return [];
  return value
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Lee los archivos CSV sintéticos del caso cero y construye un WorksiteSnapshot v1.1.
 * Distingue celda vacía (null, RN7) de 0 observado.
 */
export function loadCasoCeroFromCsvDir(
  csvDir = DEFAULT_CASO_CERO_CSV_DIR,
): WorksiteSnapshot {
  const actors: ActorDirectoryEntry[] = readCsvFile(csvDir, "actores.csv").map(
    (row) => ({
      actorId: row.actorId,
      role: row.role as CanonicalRole,
      roleLabel: row.roleLabel,
      personaName: row.personaName,
      organization: row.organization,
    }),
  );

  const workItems: WorkItem[] = readCsvFile(csvDir, "partidas.csv").map(
    (row) => ({
      workId: row.workId,
      stageId: row.stageId,
      workItemId: row.workItemId,
      name: row.name,
      totalQuantity: Number(row.totalQuantity),
      unit: row.unit,
    }),
  );

  const fronts: WorkFront[] = readCsvFile(csvDir, "frentes.csv").map((row) => ({
    workId: row.workId,
    frontId: row.frontId,
    name: row.name,
    floor: Number(row.floor),
    released: parseNullableBoolean(row.released),
    ...(row.releaseNote ? { releaseNote: row.releaseNote } : {}),
  }));

  const crews: Crew[] = readCsvFile(csvDir, "cuadrillas.csv").map((row) => ({
    workId: row.workId,
    crewId: row.crewId,
    name: row.name,
    organization: row.organization,
    ownerActorId: row.ownerActorId,
    headcount: Number(row.headcount),
    specialties: parsePipeList(row.specialties),
    available: row.available === "true",
  }));

  const requirements: MaterialRequirement[] = readCsvFile(
    csvDir,
    "requerimientos.csv",
  ).map((row) => ({
    workId: row.workId,
    requirementId: row.requirementId,
    workItemId: row.workItemId,
    materialId: row.materialId,
    materialName: row.materialName,
    technicalDescription: row.technicalDescription || null,
    unit: row.unit,
    consumptionPerUnit: Number(row.consumptionPerUnit),
    suppliedBy: row.suppliedBy as SuppliedBy,
  }));

  const plan: WorkAssignment[] = [];
  const candidateActivities: WorkAssignment[] = [];

  for (const row of readCsvFile(csvDir, "plan_semanal.csv")) {
    const assignment: WorkAssignment = {
      workId: row.workId,
      activityId: row.activityId,
      frontId: row.frontId,
      workItemId: row.workItemId,
      requirementId: row.requirementId,
      specialty: row.specialty,
      assignmentId: row.assignmentId,
      ...(row.aliasId ? { aliasId: row.aliasId } : {}),
      crewId: row.crewId,
      date: row.date,
      startTime: row.startTime,
      endTime: row.endTime,
      plannedQuantity: Number(row.plannedQuantity),
      predecessors: parsePipeList(row.predecessors),
      released: parseNullableBoolean(row.released),
      skilled: row.skilled === "true",
      available: row.available === "true",
      restrictions: parsePipeList(row.restrictions),
    };

    if (row.isCandidate === "true") {
      candidateActivities.push(assignment);
    } else {
      plan.push(assignment);
    }
  }

  const purchaseOrderLines: PurchaseOrderLine[] = readCsvFile(
    csvDir,
    "ordenes_compra.csv",
  ).map((row) => ({
    workId: row.workId,
    orderId: row.orderId || null,
    issuedAt: row.issuedAt || null,
    orderStatus: row.orderStatus as OrderStatus,
    lineId: row.lineId || null,
    materialId: row.materialId,
    unit: row.unit,
    supplierId: row.supplierId || null,
    executorId: row.executorId,
    deadlineOwnerId: row.deadlineOwnerId,
    ordered: Number(row.ordered),
    received: Number(row.received),
    allocations: row.allocationRequirementId
      ? [
          {
            requirementId: row.allocationRequirementId,
            quantity: Number(row.allocationQuantity),
          },
        ]
      : [],
  }));

  const receipts: Receipt[] = readCsvFile(csvDir, "recepciones.csv").map(
    (row) => ({
      workId: row.workId,
      deliveryId: row.deliveryId,
      materialId: row.materialId,
      unit: row.unit,
      quantity: Number(row.quantity),
      date: row.date,
      time: row.time || null,
      lineId: row.lineId || null,
      noticeId: row.noticeId || null,
    }),
  );

  const inventory: InventoryRecord[] = readCsvFile(
    csvDir,
    "inventario.csv",
  ).map((row) => ({
    workId: row.workId,
    materialId: row.materialId,
    unit: row.unit,
    onHand: parseNullableNumber(row.onHand),
    withdrawn: Number(row.withdrawn),
    reserved: [],
  }));

  return {
    contractVersion: CONTRACT_VERSION,
    workId: CASO_CERO_WORK_ID,
    workName: CASO_CERO_WORK_NAME,
    timezone: "America/Santiago",
    simulatedNow: CASO_CERO_SIMULATED_NOW,
    planVersion: 1,
    revision: 1,
    evidence: {
      workId: CASO_CERO_WORK_ID,
      revision: 1,
      source: "csv_sintetico_erp",
      sourceRecordId: "LOAD-PTAB-V1",
      observedAt: CASO_CERO_SIMULATED_NOW,
      receivedAt: CASO_CERO_SIMULATED_NOW,
      reportedBy: "ACT-ADMIN",
      verificationStatus: "verificado",
      validUntil: null,
    },
    control: {
      workId: CASO_CERO_WORK_ID,
      agentPaused: false,
      anticipationDays: 14,
      receiptNoticeDays: 2,
      dailyReportDeadline: "18:00",
      shiftBlocks: [
        { id: "AM", startTime: "08:00", endTime: "12:00" },
        { id: "PM", startTime: "13:00", endTime: "17:00" },
      ],
      dateOnlyReceiptRule: "next_workday",
    },
    actors,
    workItems,
    fronts,
    crews,
    requirements,
    plan,
    candidateActivities,
    purchaseOrderLines,
    receipts,
    inventory,
  };
}
