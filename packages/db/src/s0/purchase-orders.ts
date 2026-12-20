import type { OrderStatus, PurchaseOrderLine, WorksiteSnapshot } from "../contracts/v1.1";

export type SupplierSummary = {
  supplierId: string;
  supplierName: string;
  address: string | null;
  phone: string | null;
};

export type PurchaseOrderQuery = {
  orderId?: string;
  supplierId?: string;
  materialId?: string;
  orderStatus?: OrderStatus;
  issuedFrom?: string;
  issuedTo?: string;
  workItemId?: string;
  page?: number;
};

export type PurchaseOrderProjectionLine = PurchaseOrderLine & {
  pending: number;
};

export type PurchaseOrderProjection = {
  orderId: string;
  issuedAt: string | null;
  orderStatus: OrderStatus;
  supplier: SupplierSummary | null;
  lines: PurchaseOrderProjectionLine[];
};

export type PurchaseOrderPage = {
  page: number;
  pageSize: 10;
  totalOrders: number;
  hasMore: boolean;
  orders: PurchaseOrderProjection[];
};

const hasRequirementFromSubcontractor = (
  line: PurchaseOrderLine,
  snapshot: WorksiteSnapshot,
): boolean =>
  line.allocations.some((allocation) =>
    snapshot.requirements.some(
      (requirement) =>
        requirement.requirementId === allocation.requirementId &&
        requirement.suppliedBy === "subcontratista",
    ),
  );

export const listOwnPurchaseOrders = (
  snapshot: WorksiteSnapshot,
  suppliers: readonly SupplierSummary[],
  query: PurchaseOrderQuery = {},
): PurchaseOrderPage => {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const supplierById = new Map(suppliers.map((supplier) => [supplier.supplierId, supplier]));
  const eligibleLines = snapshot.purchaseOrderLines.filter((line) => {
    if (!line.orderId || line.orderStatus === "sin_oc" || hasRequirementFromSubcontractor(line, snapshot)) return false;
    if (query.orderId && line.orderId !== query.orderId) return false;
    if (query.supplierId && line.supplierId !== query.supplierId) return false;
    if (query.materialId && line.materialId !== query.materialId) return false;
    if (query.orderStatus && line.orderStatus !== query.orderStatus) return false;
    if (query.issuedFrom && (!line.issuedAt || line.issuedAt < query.issuedFrom)) return false;
    if (query.issuedTo && (!line.issuedAt || line.issuedAt > query.issuedTo)) return false;
    if (query.workItemId) {
      const requirementIds = new Set(
        snapshot.requirements
          .filter((requirement) => requirement.workItemId === query.workItemId)
          .map((requirement) => requirement.requirementId),
      );
      if (!line.allocations.some((allocation) => requirementIds.has(allocation.requirementId))) return false;
    }
    return true;
  });

  const grouped = new Map<string, PurchaseOrderProjection>();
  for (const line of eligibleLines) {
    const orderId = line.orderId!;
    const existing = grouped.get(orderId);
    const projectedLine: PurchaseOrderProjectionLine = {
      ...line,
      pending: Math.max(0, line.ordered - line.received),
    };
    if (existing) {
      existing.lines.push(projectedLine);
      continue;
    }
    grouped.set(orderId, {
      orderId,
      issuedAt: line.issuedAt,
      orderStatus: line.orderStatus,
      supplier: line.supplierId ? supplierById.get(line.supplierId) ?? null : null,
      lines: [projectedLine],
    });
  }

  const allOrders = [...grouped.values()].sort((a, b) => {
    if (a.issuedAt && b.issuedAt && a.issuedAt !== b.issuedAt) return b.issuedAt.localeCompare(a.issuedAt);
    if (a.issuedAt !== b.issuedAt) return a.issuedAt ? -1 : 1;
    return a.orderId.localeCompare(b.orderId);
  });
  const start = (page - 1) * 10;
  return {
    page,
    pageSize: 10,
    totalOrders: allOrders.length,
    hasMore: start + 10 < allOrders.length,
    orders: allOrders.slice(start, start + 10),
  };
};
