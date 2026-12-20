"use client";

import {
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Clock,
  Grid2x2,
  Layers,
  Package,
  PaintRoller,
  Ruler,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import type { WorkItemCardView, WorkItemStatus } from "./work-item-view";
import { quantityWithUnit } from "@/lib/format/text";

const KIND_ICON: Record<WorkItemCardView["kind"], LucideIcon> = {
  paint: PaintRoller,
  partition: Layers,
  tile: Grid2x2,
  trim: Ruler,
  other: Package,
};

const STATUS_STYLE: Record<WorkItemStatus, { label: string; filterLabel: string; icon: LucideIcon; className: string }> = {
  shortage: { label: "Con faltante", filterLabel: "Con faltante", icon: CircleAlert, className: "bg-lw-red/10 text-lw-red" },
  at_risk: { label: "En riesgo", filterLabel: "En riesgo", icon: Clock, className: "bg-lw-amber/15 text-lw-amber" },
  unverified: { label: "Por verificar", filterLabel: "Por verificar", icon: CircleHelp, className: "bg-lw-slate/15 text-texto/75" },
  covered: { label: "Cubierta", filterLabel: "Cubiertas", icon: CircleCheck, className: "bg-lw-green/15 text-lw-green" },
};

const STATUS_ORDER: WorkItemStatus[] = ["shortage", "at_risk", "unverified", "covered"];

type Filter = "all" | WorkItemStatus;

export function WorkItemsBoard({ items }: { items: WorkItemCardView[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const filters: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "Todas", count: items.length },
    ...STATUS_ORDER.map((status) => ({
      value: status,
      label: STATUS_STYLE[status].filterLabel,
      count: items.filter((item) => item.status === status).length,
    })).filter((option) => option.count > 0),
  ];
  const visible = items
    .filter((item) => filter === "all" || item.status === filter)
    .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));

  return (
    <section aria-labelledby="readiness-title" className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="readiness-title" className="font-display text-xl font-bold">
          Estado de partidas
        </h2>
        <div role="group" aria-label="Filtrar partidas" className="flex gap-1 overflow-x-auto rounded-lg bg-superficie p-1">
          {filters.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm whitespace-nowrap text-texto/75 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-fondo aria-pressed:font-semibold aria-pressed:text-texto aria-pressed:shadow-sm"
            >
              {option.label}
              <span className="lw-tabular">{option.count}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {visible.map((item) => (
          <li key={item.workItemId}>
            <WorkItemCard item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function WorkItemCard({ item }: { item: WorkItemCardView }) {
  const KindIcon = KIND_ICON[item.kind];
  const status = STATUS_STYLE[item.status];
  const StatusIcon = status.icon;

  return (
    <article aria-labelledby={`item-${item.workItemId}`} className="flex h-full flex-col rounded-2xl border border-texto/10 bg-fondo p-5 shadow-sm">
      <header className="flex items-start gap-3">
        <KindIcon className="mt-0.5 size-6 shrink-0 text-texto/75" aria-hidden />
        <div className="min-w-0 flex-1">
          <h3 id={`item-${item.workItemId}`} className="font-display text-lg leading-tight font-bold">
            {item.name}
          </h3>
          <p className="lw-tabular text-xs text-texto/75">{item.workItemId}</p>
        </div>
        <span className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}>
          <StatusIcon className="size-3.5" aria-hidden />
          {status.label}
        </span>
      </header>

      <dl className="mt-5 mb-5 grid grid-cols-2 gap-4">
        <div>
          <dt className="text-sm text-texto/75">Faltante</dt>
          <dd className="lw-tabular font-display text-2xl font-bold">{item.shortage}</dd>
        </div>
        {item.secondary && (
          <div>
            <dt className="text-sm text-texto/75">{item.secondary.label}</dt>
            <dd className="lw-tabular mt-1 flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-base font-semibold whitespace-nowrap">{item.secondary.value}</span>
              {item.secondary.time && <span className="text-sm text-texto/75">{item.secondary.time}</span>}
            </dd>
          </div>
        )}
      </dl>

      <ul aria-label="Materiales requeridos" className="mb-4 space-y-3">
        {item.materials.map((material) => {
          const materialStatus = STATUS_STYLE[material.status];
          const MaterialStatusIcon = materialStatus.icon;
          return (
            <li key={material.requirementId} className="rounded-xl border border-texto/10 bg-superficie p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-semibold">{material.name}</h4>
                  <p className="mt-0.5 text-sm text-texto/75">{material.description}</p>
                </div>
                <span className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${materialStatus.className}`}>
                  <MaterialStatusIcon className="size-3.5" aria-hidden />
                  {materialStatus.label}
                </span>
              </div>
              <p className="mt-2 lw-tabular text-sm">
                Requerido: {quantityWithUnit(material.required, material.unit)} · Faltante: {material.shortage === null ? "Por verificar" : quantityWithUnit(material.shortage, material.unit)}
              </p>
              {material.purchaseOrders.length > 0 ? (
                <ul className="mt-2 space-y-1 text-sm text-texto/75" aria-label={`Compras de ${material.name}`}>
                  {material.purchaseOrders.map((order, index) => (
                    <li key={`${order.orderId}-${index}`}>
                      {order.orderId} · {order.orderStatus} · {order.supplierName ?? "Proveedor pendiente"} · Recibido {quantityWithUnit(order.received, material.unit)} de {quantityWithUnit(order.ordered, material.unit)}
                    </li>
                  ))}
                </ul>
              ) : material.supplyOwner ? (
                <p className="mt-2 text-sm text-texto/75">
                  Suministra el subcontratista: {material.supplyOwner}. Aviso a bodega: {material.receiptNotice === "sent" ? "enviado" : "pendiente"}.
                </p>
              ) : (
                <p className="mt-2 text-sm text-lw-amber">Compra propia sin OC vinculada.</p>
              )}
              {material.evidence.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-texto/75" aria-label={`Evidencia de ${material.name}`}>
                  {material.evidence.map((evidence, index) => <li key={`${material.requirementId}-evidence-${index}`}>{evidence}</li>)}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      <details className="group mt-auto border-t border-texto/10 pt-1">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm text-texto/75 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <span>{item.summary}</span>
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="space-y-1.5 pb-1 text-sm text-texto/75">
          {item.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      </details>
    </article>
  );
}
