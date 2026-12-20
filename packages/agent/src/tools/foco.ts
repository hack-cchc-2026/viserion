// Partida en foco y reloj del chat para el agente con herramientas.
// Revisión de Oscar para Nico (2026-12-19): antes se usaba `obra.workItems[0]`, que en el caso cero es
// P-CER y no P-TAB, y la hora real del servidor en vez del reloj simulado de la obra.
import type { PrismaClient } from "@reagenda/db";
import type { WorksiteSnapshot } from "@reagenda/db/contracts";
import { CASE_ZERO_WORK_ITEM_ID } from "../orquestador/case-zero.ts";
import { sumarMinutos } from "../orquestador/reloj.ts";

type ObraFoco = Pick<WorksiteSnapshot, "workItems" | "purchaseOrderLines" | "requirements">;

/** Partida de la primera línea de OC con saldo pendiente; si no hay, la del caso cero (P-TAB). */
export function partidaPendiente(obra: ObraFoco): string {
  for (const linea of obra.purchaseOrderLines) {
    if (!linea.lineId || linea.ordered - linea.received <= 0) continue;
    const req = obra.requirements.find((r) => linea.allocations.some((a) => a.requirementId === r.requirementId));
    if (req) return req.workItemId;
  }
  return obra.workItems.some((w) => w.workItemId === CASE_ZERO_WORK_ITEM_ID)
    ? CASE_ZERO_WORK_ITEM_ID
    : (obra.workItems[0]?.workItemId ?? CASE_ZERO_WORK_ITEM_ID);
}

/** Partida sobre la que conversa el chat: la de la propuesta más reciente o, si no hay, la pendiente. */
export async function partidaEnFoco(
  db: PrismaClient,
  obra: ObraFoco & Pick<WorksiteSnapshot, "workId">,
): Promise<string> {
  const ultima = await db.alternativeProposalRecord.findFirst({
    where: { workId: obra.workId },
    orderBy: { createdAt: "desc" },
    select: { workItemId: true },
  });
  return ultima?.workItemId ?? partidaPendiente(obra);
}

/** Un minuto después del último evento de la obra (o del reloj simulado), con el desfase de la obra. */
export async function siguienteInstante(
  db: Pick<PrismaClient, "auditEventRecord">,
  obra: Pick<WorksiteSnapshot, "workId" | "simulatedNow">,
): Promise<string> {
  const eventos = await db.auditEventRecord.findMany({ where: { workId: obra.workId }, select: { occurredAt: true } });
  const base = Date.parse(obra.simulatedNow);
  const ultimo = eventos.reduce((max, e) => Math.max(max, Date.parse(e.occurredAt) || 0), base);
  return sumarMinutos(obra.simulatedNow, Math.ceil((ultimo - base) / 60_000) + 1);
}
