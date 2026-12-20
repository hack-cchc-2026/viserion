import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.(?:[cm]?[jt]s|json)$/.test(specifier) && context.parentURL?.startsWith("file:")) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const candidate = path.resolve(parentDir, `${specifier}.ts`);
      if (existsSync(candidate)) return { url: pathToFileURL(candidate).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

import { listOwnPurchaseOrders } from "./purchase-orders.ts";

const line = {
  workId: "W1", orderId: "OC-1043", issuedAt: "2026-12-17", orderStatus: "aprobada",
  lineId: "OC-1043-L1", materialId: "MAT-PLANCHA-YC", unit: "plancha", supplierId: "ACT-PROV",
  executorId: "ACT-SUB-TB", deadlineOwnerId: "ACT-TERRENO", ordered: 120, received: 20,
  allocations: [{ requirementId: "REQ-PTAB", quantity: 120 }],
};
const snapshot = {
  workId: "W1",
  purchaseOrderLines: [line],
  requirements: [{ workId: "W1", requirementId: "REQ-PTAB", workItemId: "P-TAB", suppliedBy: "constructora" }],
};
const suppliers = [
  { supplierId: "ACT-PROV", supplierName: "Suministros Andinos", address: null, phone: null },
];

test("proyecta OC propia con saldo pendiente y mantiene sus líneas agrupadas", () => {
  const secondLine = { ...line, lineId: "OC-1043-L2", materialId: "MAT-PERFIL-MET", unit: "perfil", ordered: 50, received: 50 };
  const page = listOwnPurchaseOrders({ ...snapshot, purchaseOrderLines: [line, secondLine] }, suppliers);
  const order = page.orders.find((item) => item.orderId === "OC-1043");
  assert.equal(order?.lines.length, 2);
  assert.equal(order?.lines[0]?.ordered, 120);
  assert.equal(order?.lines[0]?.received, 20);
  assert.equal(order?.lines[0]?.pending, 100);
  assert.equal(order?.supplier?.supplierName, "Suministros Andinos");
});

test("filtra por emisión y partida, excluye filas sin OC y pagina en grupos de diez", () => {
  const many = {
    ...snapshot,
    purchaseOrderLines: Array.from({ length: 12 }, (_, index) => ({
      ...line,
      orderId: `OC-${1100 + index}`,
      lineId: `OC-${1100 + index}-L1`,
      issuedAt: `2026-12-${String(10 + index).padStart(2, "0")}`,
    })),
  };
  const first = listOwnPurchaseOrders(many, suppliers, { workItemId: "P-TAB", issuedFrom: "2026-12-10" });
  const second = listOwnPurchaseOrders(many, suppliers, { workItemId: "P-TAB", page: 2 });
  assert.equal(first.orders.length, 10);
  assert.equal(first.hasMore, true);
  assert.equal(second.orders.length, 2);
  const undated = listOwnPurchaseOrders({ ...snapshot, purchaseOrderLines: [{ ...line, issuedAt: null }] }, suppliers, { issuedFrom: "2026-12-01" });
  assert.equal(undated.totalOrders, 0);
});

test("filtra por OC, proveedor, material y estado y excluye suministro del subcontratista", () => {
  const mixed = {
    ...snapshot,
    purchaseOrderLines: [
      line,
      { ...line, orderId: null, lineId: null, orderStatus: "sin_oc" },
      { ...line, orderId: "OC-SUB", lineId: "OC-SUB-L1", allocations: [{ requirementId: "REQ-SUB", quantity: 4 }] },
    ],
    requirements: [
      ...snapshot.requirements,
      { workId: "W1", requirementId: "REQ-SUB", workItemId: "P-TAB", suppliedBy: "subcontratista" },
    ],
  };
  assert.equal(listOwnPurchaseOrders(mixed, suppliers, { orderId: "OC-1043" }).orders.length, 1);
  assert.equal(listOwnPurchaseOrders(mixed, suppliers, { supplierId: "ACT-PROV" }).orders.length, 1);
  assert.equal(listOwnPurchaseOrders(mixed, suppliers, { materialId: "MAT-PLANCHA-YC", orderStatus: "aprobada" }).orders.length, 1);
  assert.equal(listOwnPurchaseOrders(mixed, suppliers, { supplierId: "ACT-NO-EXISTE" }).orders.length, 0);
  assert.equal(listOwnPurchaseOrders(mixed, suppliers).totalOrders, 1);
});
