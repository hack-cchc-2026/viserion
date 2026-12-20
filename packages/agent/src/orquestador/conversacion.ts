// Chat de la obra (GET /api/conversation) reconstruido desde SQLite: avisos de S1 dirigidos a
// quien mira (InternalNotice), consultas del agente (AuditEventRecord), respuestas del proveedor (DeliveryCommitmentRecord), la cuenta de S1
// y las propuestas de S4 (AlternativeProposalRecord). No hay tabla de mensajes: el chat se
// reconstruye igual tras un reinicio (escenario «Reconstrucción» de decision-center).
// La forma coincide con conversationSchema de app-web (lib/contracts), que valida la respuesta.
// [R] La cuenta se recalcula sobre la línea base (plan v1) de S0, porque las evaluaciones no se
// guardan. Vale mientras las revisiones ocurran antes de cambiar el plan, como en el caso cero.
// Decisiones, plan actualizado y mensajes libres quedan fuera de este primer incremento.
import type { PrismaClient } from "@reagenda/db";
import type {
  ActorDirectoryEntry,
  AlternativeProposal,
  Crew,
  DeliveryCommitment,
  ReadinessEvaluation,
  WorkFront,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import type { Compromiso } from "../compromiso.ts";
import { compromisosDeLinea } from "../persistencia.ts";
import { evaluarLinea } from "./evaluacion.ts";
import { sumarMinutos } from "./reloj.ts";

export const AUTOR_AGENTE = "agent";

type Base = { entryId: string; occurredAt: string };
export type EntradaConversacion =
  | (Base & { kind: "message"; authorId: string; text: string })
  | (Base & { kind: "shortage"; text: string; evaluation: ReadinessEvaluation; commitment: DeliveryCommitment })
  | (Base & { kind: "proposal"; text: string | null; proposal: AlternativeProposal });

export type Conversacion = {
  contractVersion: "1.1";
  workId: string;
  workName: string;
  viewerActorId: string;
  agentPaused: boolean;
  planVersion: number;
  actors: ActorDirectoryEntry[];
  fronts: WorkFront[];
  crews: Crew[];
  entries: EntradaConversacion[];
};

const ACCIONES_VISIBLES = ["consultar_proveedor", "solicitar_aclaracion_interna", "consulta_bloqueada"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function diaSemana(fecha: string): string {
  const [a, m, d] = fecha.split("-").map(Number);
  return `${DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()]} ${d}`;
}

function textoCuenta(e: ReadinessEvaluation): string {
  const faltantes = e.shortages.filter((b) => b.shortageQuantity > 0);
  if (!faltantes.length) return "Con esas entregas, todos los bloques quedan cubiertos. Esta es la cuenta:";
  const dias = [...new Set(faltantes.map((b) => diaSemana(b.date)))].join(" y ");
  return `Con esas entregas, el ${dias} faltan ${e.totalShortageQuantity} ${faltantes[0].unit}s. Esta es la cuenta:`;
}

function primerMotivo(c: Compromiso): string {
  return (c.clarificationReason ?? "La respuesta no es clara.").split(/(?<=\.)\s/)[0];
}

async function lineaBase(db: PrismaClient, obra: WorksiteSnapshot): Promise<WorksiteSnapshot> {
  const fila = await db.worksiteBaseline.findUnique({ where: { workId: obra.workId } });
  return fila ? (JSON.parse(fila.snapshotJson) as WorksiteSnapshot) : obra;
}

export async function construirConversacion({
  db,
  workId,
  viewerActorId,
}: {
  db: PrismaClient;
  workId: string;
  viewerActorId: string;
}): Promise<Conversacion | null> {
  const obra = await getCurrentWorksite(workId, db);
  if (!obra) return null;
  const base = await lineaBase(db, obra);
  const entradas: EntradaConversacion[] = [];

  // Avisos preventivos de S1 al responsable. El instante es el de su evento de auditoría (hora
  // simulada de la obra). Se agregan primero para que, a la misma hora, precedan a la consulta.
  const avisos = await db.internalNotice.findMany({ where: { workId, recipientId: viewerActorId }, orderBy: { createdAt: "asc" } });
  const instantes = new Map(
    (await db.auditEventRecord.findMany({ where: { eventId: { in: avisos.map((a) => `EVT-${a.noticeId}`) } }, select: { eventId: true, occurredAt: true } })).map(
      (e) => [e.eventId, e.occurredAt],
    ),
  );
  for (const a of avisos) {
    entradas.push({
      entryId: `ENT-${a.noticeId}`,
      kind: "message",
      occurredAt: instantes.get(`EVT-${a.noticeId}`) ?? obra.simulatedNow,
      authorId: AUTOR_AGENTE,
      text: a.body,
    });
  }

  const eventos = await db.auditEventRecord.findMany({
    where: { workId, category: "consulta", action: { in: ACCIONES_VISIBLES } },
    orderBy: { occurredAt: "asc" },
  });
  for (const e of eventos) {
    entradas.push({
      entryId: `ENT-${e.eventId}`,
      kind: "message",
      occurredAt: e.occurredAt,
      authorId: AUTOR_AGENTE,
      text: e.summary,
    });
  }

  const lineas = obra.purchaseOrderLines.map((l) => l.lineId).filter((id): id is string => id !== null);
  for (const lineId of lineas) {
    const compromisos = await compromisosDeLinea(db, workId, lineId);
    for (const c of compromisos) {
      entradas.push({ entryId: `ENT-${c.eventId}`, kind: "message", occurredAt: c.evidence.receivedAt, authorId: c.supplierId, text: c.original });
      if (c.status !== "confirmado") {
        const proveedor = obra.actors.find((a) => a.actorId === c.supplierId)?.personaName ?? "el proveedor";
        entradas.push({
          entryId: `ENT-${c.eventId}-ACLARAR`,
          kind: "message",
          occurredAt: sumarMinutos(c.evidence.receivedAt, 1),
          authorId: AUTOR_AGENTE,
          text: `No tomé la respuesta de ${proveedor}: ${primerMotivo(c)} Lo confirmado no cambia.`,
        });
        continue;
      }
      const evaluacion = evaluarLinea(base, lineId, c, { revision: c.revision, evaluatedAt: sumarMinutos(c.evidence.receivedAt, 1) });
      if (evaluacion) {
        entradas.push({ entryId: `ENT-${evaluacion.evidence.sourceRecordId}`, kind: "shortage", occurredAt: evaluacion.evaluatedAt, text: textoCuenta(evaluacion), evaluation: evaluacion, commitment: c });
      }
    }
  }

  const propuestas = await db.alternativeProposalRecord.findMany({ where: { workId }, orderBy: { createdAt: "asc" } });
  for (const p of propuestas) {
    const proposal: AlternativeProposal = {
      contractVersion: "1.1",
      proposalId: p.proposalId,
      workId: p.workId,
      revision: p.revision,
      workItemId: p.workItemId,
      affectedAssignments: JSON.parse(p.affectedAssignmentsJson),
      recommendedFrontId: p.recommendedFrontId,
      alternatives: JSON.parse(p.alternativesJson),
      status: p.status as AlternativeProposal["status"],
      reasons: JSON.parse(p.reasonsJson),
      evidence: JSON.parse(p.evidenceJson),
    };
    entradas.push({
      entryId: `ENT-${p.proposalId}`,
      kind: "proposal",
      occurredAt: proposal.evidence.observedAt,
      text: "Para que la cuadrilla no pierda la jornada, te propongo esto:",
      proposal,
    });
  }

  // Orden cronológico estable: a igual instante se conserva el orden del flujo.
  const ordenadas = entradas.map((e, i) => ({ e, i })).sort((x, y) => Date.parse(x.e.occurredAt) - Date.parse(y.e.occurredAt) || x.i - y.i);
  return {
    contractVersion: "1.1",
    workId: obra.workId,
    workName: obra.workName,
    viewerActorId,
    agentPaused: obra.control.agentPaused,
    planVersion: obra.planVersion,
    actors: obra.actors,
    fronts: obra.fronts,
    crews: obra.crews,
    entries: ordenadas.map(({ e }) => e),
  };
}
