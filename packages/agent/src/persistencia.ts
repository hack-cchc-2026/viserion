// Persistencia de S3 sobre el esquema de S0 (tarea 1.3): consultas en AuditEventRecord y
// compromisos en DeliveryCommitmentRecord. No agrega tablas.
// La regla de una consulta por línea y revisión (RN9) la garantiza la clave primaria del evento:
// un segundo registro con la misma clave falla y se informa como «duplicada». El reinicio de
// obra de S0 borra estos eventos, por lo que tras reiniciar se vuelve a consultar.
import type { PrismaClient } from "@reagenda/db";
import { Compromiso } from "./compromiso.ts";
import { idEventoConsulta, type DecisionConsulta } from "./consulta.ts";

export type BaseAgente = Pick<PrismaClient, "auditEventRecord" | "deliveryCommitmentRecord">;

export type ResultadoRegistro = "registrada" | "duplicada" | "sin_registro";

export type OrigenSolicitanteContacto = "chat" | "revision_manual" | "analisis_diario";
export type ContextoSolicitanteContacto = {
  actorId: string | null;
  source: OrigenSolicitanteContacto;
};

const ACCIONES_QUE_CUENTAN = ["consultar_proveedor", "solicitar_aclaracion_interna"];
const PREFIJO = idEventoConsulta("");

// Error de unicidad de Prisma, sin importar el cliente en tiempo de ejecución.
function esDuplicado(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";
}

export async function clavesConsultadas(db: BaseAgente, workId: string): Promise<Set<string>> {
  const filas = await db.auditEventRecord.findMany({
    where: { workId, category: "consulta", action: { in: ACCIONES_QUE_CUENTAN } },
    select: { eventId: true },
  });
  return new Set(filas.map((f) => f.eventId.slice(PREFIJO.length)));
}

// Registrar antes de entregar: el orquestador envía el mensaje solo si el resultado es «registrada».
export async function registrarDecision(
  db: BaseAgente,
  decision: DecisionConsulta,
  solicitante?: ContextoSolicitanteContacto,
): Promise<ResultadoRegistro> {
  if (decision.accion === "omitir") return "sin_registro";
  const e = decision.evento;
  try {
    await db.auditEventRecord.create({
      data: {
        eventId: e.eventId,
        workId: e.workId,
        workItemId: e.workItemId,
        proposalId: e.proposalId,
        revision: e.revision,
        category: e.category,
        actorId: e.actorId,
        role: e.role,
        action: e.action,
        summary: e.summary,
        reason: e.reason,
        occurredAt: e.occurredAt,
        // add-live-multiuser-chat: destinatario y línea quedan en la evidencia para el canal externo.
        // No son parte de evidenceSchema: se leen solo en el servidor.
        evidenceJson: JSON.stringify(
          decision.accion === "enviar"
            ? {
                ...e.evidence,
                toActorId: decision.mensaje.toActorId,
                lineId: decision.consulta.lineId,
                contactDetail: {
                  schemaVersion: 1,
                  contactId: e.eventId,
                  requesterActorId: solicitante?.actorId ?? null,
                  requesterSource: solicitante?.source ?? "desconocido",
                  recipientActorId: decision.mensaje.toActorId,
                  workItemId: decision.consulta.workItemId,
                  orderId: decision.consulta.orderId,
                  lineId: decision.consulta.lineId,
                  requestedAt: e.occurredAt,
                },
              }
            : decision.accion === "aclarar_interno"
              ? { ...e.evidence, toActorId: decision.mensaje.toActorId }
              : e.evidence,
        ),
        resultingPlanVersion: e.resultingPlanVersion,
      },
    });
    return "registrada";
  } catch (error) {
    if (esDuplicado(error)) return "duplicada";
    throw error;
  }
}

// Un mismo mensaje del proveedor (eventId) se guarda una sola vez.
export async function guardarCompromiso(db: BaseAgente, compromiso: Compromiso): Promise<Exclude<ResultadoRegistro, "sin_registro">> {
  try {
    await db.deliveryCommitmentRecord.create({
      data: {
        eventId: compromiso.eventId,
        workId: compromiso.workId,
        revision: compromiso.revision,
        lineId: compromiso.lineId,
        materialId: compromiso.materialId,
        supplierId: compromiso.supplierId,
        original: compromiso.original,
        tranchesJson: JSON.stringify(compromiso.tranches),
        status: compromiso.status,
        clarificationReason: compromiso.clarificationReason ?? null,
        evidenceJson: JSON.stringify(compromiso.evidence),
      },
    });
    return "registrada";
  } catch (error) {
    if (esDuplicado(error)) return "duplicada";
    throw error;
  }
}

// Para la regla «con compromiso confirmado no se vuelve a preguntar».
export async function hayCompromisoConfirmado(db: BaseAgente, workId: string, lineId: string, revision: number): Promise<boolean> {
  const n = await db.deliveryCommitmentRecord.count({ where: { workId, lineId, revision, status: "confirmado" } });
  return n > 0;
}

// Compromisos guardados de una línea, reconstruidos y verificados con el esquema del contrato.
// Para elegir el vigente usar compromisoVigente; para un mensaje nuevo, decidirLlegada.
export async function compromisosDeLinea(db: BaseAgente, workId: string, lineId: string): Promise<Compromiso[]> {
  const filas = await db.deliveryCommitmentRecord.findMany({ where: { workId, lineId } });
  return filas.map((f) =>
    Compromiso.parse({
      contractVersion: "1.1",
      eventId: f.eventId,
      workId: f.workId,
      revision: f.revision,
      lineId: f.lineId,
      materialId: f.materialId,
      supplierId: f.supplierId,
      original: f.original,
      tranches: JSON.parse(f.tranchesJson),
      status: f.status,
      clarificationReason: f.clarificationReason,
      evidence: JSON.parse(f.evidenceJson),
    }),
  );
}
