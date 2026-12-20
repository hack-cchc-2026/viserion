/**
 * Contrato compartido v1.1 (S0–S7) de Leadway.
 * Fuente normativa propuesta: openspec/changes/coordinate-material-shortage/design.md
 *
 * Convenciones:
 * - Fechas ISO: YYYY-MM-DD
 * - Horas locales en America/Santiago: HH:mm
 * - Instantes con zona: ISO 8601 con offset (ej. 2026-12-14T08:00:00-03:00)
 * - Valor desconocido = null (nunca confundir con 0 observado, RN7).
 * - Todo registro pertenece a una sola obra (workId).
 */

export const CONTRACT_VERSION = "1.1" as const;

export const CANONICAL_ROLES = [
  "admin",
  "site_manager",
  "warehouse",
  "procurement",
  "supplier",
  "subcontractor",
] as const;

export type CanonicalRole = (typeof CANONICAL_ROLES)[number];

export const SUPPLIED_BY_VALUES = ["constructora", "subcontratista"] as const;
export type SuppliedBy = (typeof SUPPLIED_BY_VALUES)[number];

export const ORDER_STATUS_VALUES = ["sin_oc", "emitida", "aprobada"] as const;
export type OrderStatus = (typeof ORDER_STATUS_VALUES)[number];

export const VERIFICATION_STATUS_VALUES = [
  "verificado",
  "pendiente",
  "conflicto",
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUS_VALUES)[number];

export const READINESS_STATUS_VALUES = [
  "verde",
  "amarillo",
  "rojo",
  "por_verificar",
] as const;
export type ReadinessStatus = (typeof READINESS_STATUS_VALUES)[number];

export const COMMITMENT_STATUS_VALUES = ["confirmado", "por_aclarar"] as const;
export type CommitmentStatus = (typeof COMMITMENT_STATUS_VALUES)[number];

export const PROPOSAL_STATUS_VALUES = [
  "propuesta",
  "invalidada",
  "espera_conformidad",
  "aplicada",
  "rechazada",
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUS_VALUES)[number];

export const DECISION_ACTION_VALUES = [
  "corregir",
  "rechazar",
  "aprobar",
  "confirmar_cuadrilla",
  "declinar_cuadrilla",
  "pausar_agente",
  "reanudar_agente",
  "reiniciar_obra",
] as const;
export type DecisionAction = (typeof DECISION_ACTION_VALUES)[number];

export interface ActorDirectoryEntry {
  actorId: string;
  role: CanonicalRole;
  roleLabel: string;
  personaName: string;
  organization: string;
}

export interface Evidence {
  workId: string;
  revision: number;
  source: string;
  sourceRecordId: string;
  observedAt: string;
  receivedAt: string;
  reportedBy: string;
  verificationStatus: VerificationStatus;
  validUntil?: string | null;
}

export interface WorkItem {
  workId: string;
  stageId: string;
  workItemId: string;
  name: string;
  totalQuantity: number;
  unit: string;
}

export interface WorkFront {
  workId: string;
  frontId: string;
  name: string;
  floor: number;
  released: boolean | null;
  releaseNote?: string;
}

export interface Crew {
  workId: string;
  crewId: string;
  name: string;
  organization: string;
  ownerActorId: string;
  headcount: number;
  specialties: string[];
  available: boolean;
}

export interface MaterialRequirement {
  workId: string;
  requirementId: string;
  workItemId: string;
  materialId: string;
  materialName: string;
  technicalDescription: string | null;
  unit: string;
  consumptionPerUnit: number;
  suppliedBy: SuppliedBy;
}

export interface WorkAssignment {
  workId: string;
  activityId: string;
  frontId: string;
  workItemId: string;
  requirementId: string;
  specialty: string;
  assignmentId: string;
  /** Equivalencia con §10 de la definición funcional (ej. TB1 -> A1). */
  aliasId?: string;
  crewId: string;
  date: string;
  startTime: string;
  endTime: string;
  plannedQuantity: number;
  predecessors: string[];
  released: boolean | null;
  skilled: boolean;
  available: boolean;
  restrictions: string[];
}

export interface OrderAllocation {
  requirementId: string;
  quantity: number;
}

export interface PurchaseOrderLine {
  workId: string;
  orderId: string | null;
  issuedAt: string | null;
  orderStatus: OrderStatus;
  lineId: string | null;
  materialId: string;
  unit: string;
  supplierId: string | null;
  supplierName?: string | null;
  executorId: string;
  deadlineOwnerId: string;
  ordered: number;
  received: number;
  allocations: OrderAllocation[];
}

export interface Receipt {
  workId: string;
  deliveryId: string;
  materialId: string;
  unit: string;
  quantity: number;
  date: string;
  time: string | null;
  /** XOR obligatorio en P0: exactamente uno de lineId o noticeId debe venir informado. */
  lineId: string | null;
  noticeId: string | null;
}

export interface StockReservation {
  assignmentId: string;
  quantity: number;
}

export interface InventoryRecord {
  workId: string;
  materialId: string;
  unit: string;
  /** null representa stock desconocido (RN7); 0 representa cero observado. */
  onHand: number | null;
  withdrawn: number;
  reserved: StockReservation[];
}

export interface ShiftBlockConfig {
  id: string;
  startTime: string;
  endTime: string;
}

export interface WorksiteControl {
  workId: string;
  agentPaused: boolean;
  anticipationDays: number;
  receiptNoticeDays: number;
  dailyReportDeadline: string;
  shiftBlocks: ShiftBlockConfig[];
  dateOnlyReceiptRule: "next_workday";
}

export interface WorksiteSnapshot {
  contractVersion: typeof CONTRACT_VERSION;
  workId: string;
  workName: string;
  timezone: "America/Santiago";
  simulatedNow: string;
  planVersion: number;
  revision: number;
  evidence: Evidence;
  control: WorksiteControl;
  actors: ActorDirectoryEntry[];
  workItems: WorkItem[];
  fronts: WorkFront[];
  crews: Crew[];
  requirements: MaterialRequirement[];
  plan: WorkAssignment[];
  candidateActivities: WorkAssignment[];
  purchaseOrderLines: PurchaseOrderLine[];
  receipts: Receipt[];
  inventory: InventoryRecord[];
}

export interface CommitmentTranche {
  quantity: number;
  unit: string;
  date: string;
  time: string | null;
}

export interface DeliveryCommitment {
  contractVersion: typeof CONTRACT_VERSION;
  eventId: string;
  workId: string;
  revision: number;
  lineId: string;
  materialId: string;
  supplierId: string;
  original: string;
  tranches: CommitmentTranche[];
  status: CommitmentStatus;
  clarificationReason?: string | null;
  evidence: Evidence;
}

export interface BlockShortage {
  assignmentId: string;
  aliasId?: string;
  activityId: string;
  frontId: string;
  crewId: string;
  date: string;
  startTime: string;
  endTime: string;
  requirementId: string;
  materialId: string;
  unit: string;
  requiredQuantity: number;
  coveredByStock: number;
  coveredByProjection: number;
  shortageQuantity: number;
}

/** Déficit conjunto sin atribuir stock a una cuadrilla antes de que terreno decida. */
export interface ConcurrentDemand {
  requirementId: string;
  materialId: string;
  unit: string;
  date: string;
  startTime: string;
  assignmentIds: string[];
  requiredQuantity: number;
  availableQuantity: number;
  shortageQuantity: number;
  allocationStatus: "pendiente_terreno";
}

export interface WorkItemRestriction {
  restrictionId: string;
  type:
    | "faltante_por_bloque"
    | "sin_oc"
    | "sin_despacho_confirmado"
    | "sin_aviso_recepcion"
    | "dato_desconocido"
    | "conflicto_evidencia";
  ownerRole: CanonicalRole;
  ownerId: string | null;
  status: "abierta" | "en_aclaracion" | "cerrada";
  reason: string;
}

export interface MaterialReadiness {
  requirementId: string;
  materialId: string;
  materialName: string;
  technicalDescription: string | null;
  unit: string;
  suppliedBy: SuppliedBy;
  readiness: ReadinessStatus;
  totalShortageQuantity: number;
  shortages: BlockShortage[];
  concurrentDemands: ConcurrentDemand[];
  restrictions: WorkItemRestriction[];
}

export interface ReadinessEvaluation {
  contractVersion: typeof CONTRACT_VERSION;
  workId: string;
  workItemId: string;
  revision: number;
  evaluatedAt: string;
  readiness: ReadinessStatus;
  progress: number | null;
  deviation: number | null;
  physicalStockOnHand: number | null;
  materials: MaterialReadiness[];
  totalShortageQuantity: number;
  shortages: BlockShortage[];
  concurrentDemands?: ConcurrentDemand[];
  restrictions: WorkItemRestriction[];
  evidence: Evidence;
}

export interface AlternativeChecks {
  sameSpecialty: boolean;
  freeMaterial: boolean;
  predecessorsReady: boolean;
  frontReleased: boolean | null;
  crewAvailable: boolean;
}

export interface AlternativeCandidate {
  frontId: string;
  frontName: string;
  activityId: string;
  requirementId: string;
  materialId: string;
  specialty: string;
  plannedQuantityPerBlock: number;
  requiredMaterialTotal: number;
  availableStock: number | null;
  eligible: boolean;
  checks: AlternativeChecks;
  reasons: string[];
}

export interface AlternativeProposal {
  contractVersion: typeof CONTRACT_VERSION;
  proposalId: string;
  workId: string;
  revision: number;
  workItemId: string;
  /** Identidad de la combinación concreta evaluada; null en propuestas históricas de frente único. */
  optionId?: string | null;
  moves?: AlternativeProposalMove[];
  affectedAssignments: string[];
  recommendedFrontId: string | null;
  alternatives: AlternativeCandidate[];
  status: ProposalStatus;
  reasons: string[];
  evidence: Evidence;
}

export interface AlternativeProposalMove {
  assignmentId: string;
  frontId: string;
  crewId: string;
  activityId: string;
  requirementId: string;
  materialId: string;
  unit: string;
  plannedQuantity: number;
}

export interface DecisionRecord {
  contractVersion: typeof CONTRACT_VERSION;
  eventId: string;
  workId: string;
  workItemId: string;
  proposalId: string | null;
  revision: number;
  actorId: string;
  role: CanonicalRole;
  action: DecisionAction;
  reason: string;
  occurredAt: string;
  evidence: Evidence;
  resultingPlanVersion: number;
}

export interface AuditEvent {
  eventId: string;
  workId: string;
  workItemId: string;
  proposalId: string | null;
  revision: number;
  category:
    | "carga"
    | "consulta"
    | "compromiso"
    | "evaluacion"
    | "propuesta"
    | "decision"
    | "plan"
    | "control"
    | "aviso";
  actorId: string;
  role: CanonicalRole | "agent";
  action: string;
  summary: string;
  reason: string | null;
  occurredAt: string;
  evidence: Evidence;
  resultingPlanVersion: number;
}

export interface AuditLogResponse {
  contractVersion: typeof CONTRACT_VERSION;
  workId: string;
  workItemId: string;
  currentPlanVersion: number;
  agentPaused: boolean;
  events: AuditEvent[];
}

/** Contratos HTTP propuestos para S0 (Plan 1.2 / 1.3). */
export interface LoadWorksiteRequest {
  actorId: string;
  role: CanonicalRole;
  snapshot: WorksiteSnapshot;
}

export interface LoadWorksiteResponse {
  ok: boolean;
  workId: string;
  planVersion: number;
  revision: number;
  source: string;
  observedAt: string;
  errors?: Array<{ rowRef: string; reason: string }>;
}

export interface ResetWorksiteRequest {
  workId: string;
  actorId: string;
  role: CanonicalRole;
  reason: string;
}

export interface ResetWorksiteResponse {
  ok: boolean;
  workId: string;
  planVersion: number;
  revision: number;
  simulatedNow: string;
  restoredAt: string;
}

export type DailyPreventiveAnalysisRequest = Record<string, never>;

export type DailyPreventiveAnalysisWorkStatus = "completed" | "paused" | "failed";
export type DailyPreventiveAnalysisPtabStatus = "completed" | "not_applicable" | "paused" | "failed";

export interface DailyPreventiveAnalysisWorkResult {
  workId: string;
  status: DailyPreventiveAnalysisWorkStatus;
  ptabDispatch: DailyPreventiveAnalysisPtabStatus;
}

export interface DailyPreventiveAnalysisResponse {
  results: DailyPreventiveAnalysisWorkResult[];
}
