// «Revisar ahora» (POST /api/reviews): orquestador del flujo fijo S3 → S1 → S4 sobre SQLite.
// Requisitos «Consulta anticipada» e «Interpretación de compromisos» de supply-confirmation;
// tarea 2.1 de coordinate-material-shortage. Comprueba pausa, revisión y vigencia antes de actuar.
// Idempotente: revisar dos veces no repite consulta, respuesta, cuenta ni propuesta.
import type Anthropic from "@anthropic-ai/sdk";
import type { PrismaClient } from "@reagenda/db";
import { reviewPtabDispatch } from "@reagenda/db/s1";
import type { AuditEvent, CanonicalRole, ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { proposeAlternative } from "@reagenda/engine/proposal-review";
import type { ContextoLinea } from "../compromiso.ts";
import { ErrorConsulta, idEventoConsulta, prepararConsulta } from "../consulta.ts";
import { ErrorModelo, interpretarRespuesta } from "../extraer.ts";
import { clavesConsultadas, compromisosDeLinea, guardarCompromiso, hayCompromisoConfirmado, registrarDecision } from "../persistencia.ts";
import { compromisoVigente, decidirLlegada } from "../vigencia.ts";
import { evaluarLinea } from "./evaluacion.ts";
import { respuestaGuionada } from "./guion.ts";
import { sumarMinutos } from "./reloj.ts";

export type ActorRevision = { actorId: string; role: CanonicalRole; workId: string };

export type ResultadoRevision =
  | { ok: true; consultas: number; compromisos: number; propuestas: number }
  | { ok: false; status: 403 | 404 | 409 | 503; error: string };

const ROLES_QUE_REVISAN: readonly CanonicalRole[] = ["admin", "site_manager"];

class Conflicto extends Error {}

const esDuplicado = (e: unknown) => typeof e === "object" && e !== null && (e as { code?: unknown }).code === "P2002";

async function crearSiNoExiste(crear: () => Promise<unknown>): Promise<boolean> {
  try {
    await crear();
    return true;
  } catch (e) {
    if (esDuplicado(e)) return false;
    throw e;
  }
}

function eventoAgente(
  obra: WorksiteSnapshot,
  { evidence, ...e }: Pick<AuditEvent, "eventId" | "workItemId" | "proposalId" | "revision" | "category" | "action" | "summary" | "occurredAt" | "evidence">,
) {
  return { ...e, workId: obra.workId, actorId: "agente", role: "agent", reason: null, evidenceJson: JSON.stringify(evidence), resultingPlanVersion: obra.planVersion };
}

async function procesarRespuesta(
  db: PrismaClient,
  cliente: Anthropic,
  obra: WorksiteSnapshot,
  lineId: string,
  consultadaEn: string,
): Promise<"guardado" | "sin_cambio"> {
  const linea = obra.purchaseOrderLines.find((l) => l.lineId === lineId)!;
  const guion = respuestaGuionada(obra.workId, lineId, linea.supplierId);
  if (!guion || !linea.supplierId) return "sin_cambio";
  const recibidos = await compromisosDeLinea(db, obra.workId, lineId);
  // Una reentrega ya procesada se reconoce antes de llamar al modelo: no gasta tokens.
  if (recibidos.some((c) => c.evidence.sourceRecordId === guion.messageId)) return "sin_cambio";

  const contexto: ContextoLinea = {
    workId: obra.workId,
    // La respuesta del proveedor abre la revisión siguiente de la obra.
    revision: obra.revision + 1,
    lineId,
    materialId: linea.materialId,
    supplierId: linea.supplierId,
    unit: linea.unit,
    openBalance: linea.ordered - linea.received,
    today: obra.simulatedNow.slice(0, 10),
  };
  const { compromiso } = await interpretarRespuesta(
    cliente,
    { eventId: guion.eventId, messageId: guion.messageId, original: guion.texto, receivedAt: sumarMinutos(consultadaEn, guion.minutosDespues) },
    contexto,
  );
  const llegada = decidirLlegada(compromisoVigente(recibidos), compromiso, recibidos).decision;
  if (llegada === "duplicado" || llegada === "desfasado") return "sin_cambio";
  if (llegada === "aclarar") {
    await guardarCompromiso(db, compromiso);
    return "guardado";
  }
  // Reemplazar: el compromiso y la revisión nueva de la obra se guardan juntos.
  await db.$transaction(async (tx) => {
    const avance = await tx.work.updateMany({
      where: { workId: obra.workId, revision: obra.revision, planVersion: obra.planVersion },
      data: {
        revision: contexto.revision,
        source: compromiso.evidence.source,
        sourceRecordId: compromiso.evidence.sourceRecordId,
        observedAt: compromiso.evidence.observedAt,
        receivedAt: compromiso.evidence.receivedAt,
        reportedBy: compromiso.evidence.reportedBy,
        verificationStatus: compromiso.evidence.verificationStatus,
        validUntil: compromiso.evidence.validUntil ?? null,
      },
    });
    if (avance.count !== 1) throw new Conflicto();
    if ((await guardarCompromiso(tx, compromiso)) !== "registrada") throw new Conflicto();
  });
  return "guardado";
}

async function evaluarYProponer(db: PrismaClient, workId: string, lineId: string): Promise<number> {
  const obra = await getCurrentWorksite(workId, db);
  if (!obra) return 0;
  const recibidos = await compromisosDeLinea(db, obra.workId, lineId);
  const vigente = compromisoVigente(recibidos);
  if (!vigente || vigente.revision !== obra.revision) return 0;
  const evaluacion = evaluarLinea(obra, lineId, vigente, { revision: obra.revision, evaluatedAt: sumarMinutos(vigente.evidence.receivedAt, 1) });
  if (!evaluacion) return 0;

  await crearSiNoExiste(() =>
    db.auditEventRecord.create({
      data: eventoAgente(obra, {
        eventId: `EVT-${evaluacion.evidence.sourceRecordId}`,
        workItemId: evaluacion.workItemId,
        proposalId: null,
        revision: evaluacion.revision,
        category: "evaluacion",
        action: "calcular_faltante",
        summary: resumenEvaluacion(evaluacion),
        occurredAt: evaluacion.evaluatedAt,
        evidence: evaluacion.evidence,
      }),
    }),
  );
  if (evaluacion.totalShortageQuantity === 0) return 0;

  const proposalId = `PROP-${evaluacion.workItemId}-R${evaluacion.revision}`;
  const propuesta = proposeAlternative(obra, evaluacion, proposalId);
  if (!propuesta) return 0;
  const creada = await crearSiNoExiste(() =>
    db.alternativeProposalRecord.create({
      data: {
        proposalId,
        workId: propuesta.workId,
        revision: propuesta.revision,
        workItemId: propuesta.workItemId,
        affectedAssignmentsJson: JSON.stringify(propuesta.affectedAssignments),
        recommendedFrontId: propuesta.recommendedFrontId,
        alternativesJson: JSON.stringify(propuesta.alternatives),
        status: propuesta.status,
        reasonsJson: JSON.stringify(propuesta.reasons),
        evidenceJson: JSON.stringify(propuesta.evidence),
      },
    }),
  );
  if (creada) {
    await crearSiNoExiste(() =>
      db.auditEventRecord.create({
        data: eventoAgente(obra, {
          eventId: `EVT-${proposalId}`,
          workItemId: propuesta.workItemId,
          proposalId,
          revision: propuesta.revision,
          category: "propuesta",
          action: "proponer_alternativa",
          summary: `Propuesta para ${propuesta.affectedAssignments.join(" y ")}: ${propuesta.recommendedFrontId ?? "terreno elige frente"}.`,
          occurredAt: evaluacion.evaluatedAt,
          evidence: propuesta.evidence,
        }),
      }),
    );
  }
  return creada ? 1 : 0;
}

export function resumenEvaluacion(e: ReadinessEvaluation): string {
  const faltantes = e.shortages.filter((b) => b.shortageQuantity > 0);
  if (!faltantes.length) return `Bloques de ${e.workItemId} cubiertos con stock y compromisos.`;
  const unidad = faltantes[0].unit;
  return `Faltan ${e.totalShortageQuantity} ${unidad}s en ${faltantes.map((b) => b.aliasId ?? b.assignmentId).join(" y ")}.`;
}

export async function revisarObra({ db, cliente, actor }: { db: PrismaClient; cliente: Anthropic; actor: ActorRevision }): Promise<ResultadoRevision> {
  if (!ROLES_QUE_REVISAN.includes(actor.role)) return { ok: false, status: 403, error: "Tu cargo no puede revisar la obra." };
  const inicial = await getCurrentWorksite(actor.workId, db);
  if (!inicial) return { ok: false, status: 404, error: `La obra ${actor.workId} aún no ha sido cargada.` };

  // Aviso preventivo de S1 a terreno, una vez por tipo, obra, partida, material y revisión
  // (monitor-partida-readiness). Acordado con Seba: el chat lo muestra y S3 no lo repite.
  // [R] La revisión de S1 cubre solo P-TAB; en otras obras responde 422 y se sigue con S3.
  // En pausa no escribe y el bucle de abajo registra el bloqueo y responde 409.
  await reviewPtabDispatch(actor.workId, db);

  let consultas = 0;
  let compromisos = 0;
  let propuestas = 0;
  try {
    for (const { lineId } of inicial.purchaseOrderLines) {
      // Cada línea parte de la obra vigente: una respuesta anterior pudo abrir otra revisión.
      const obra = await getCurrentWorksite(actor.workId, db);
      const linea = obra?.purchaseOrderLines.find((l) => l.lineId === lineId);
      if (!obra || !lineId || !linea || linea.ordered - linea.received <= 0) continue;
      let decision;
      try {
        decision = prepararConsulta({
          obra,
          lineId,
          clavesEnviadas: await clavesConsultadas(db, obra.workId),
          compromisoConfirmado: await hayCompromisoConfirmado(db, obra.workId, lineId, obra.revision),
        });
      } catch (e) {
        if (e instanceof ErrorConsulta) continue; // Línea sin uso en el plan o sin responsable en el directorio.
        throw e;
      }
      if (decision.accion === "bloqueada") {
        await registrarDecision(db, decision);
        return { ok: false, status: 409, error: "El agente está en pausa. No se envió nada y quedó registrado." };
      }
      if (decision.accion !== "omitir" && (await registrarDecision(db, decision)) === "registrada") consultas++;

      const clave =
        decision.accion === "enviar" ? decision.consulta.clave : decision.accion === "omitir" && decision.motivo === "duplicada" ? decision.clave : null;
      const evento = clave
        ? await db.auditEventRecord.findUnique({ where: { eventId: idEventoConsulta(clave) }, select: { occurredAt: true } })
        : null;
      if (evento && (await procesarRespuesta(db, cliente, obra, lineId, evento.occurredAt)) === "guardado") compromisos++;
      // Cuenta y propuesta se reintentan siempre: son idempotentes y cubren una revisión cortada a medias.
      propuestas += await evaluarYProponer(db, obra.workId, lineId);
    }
  } catch (e) {
    if (e instanceof ErrorModelo) {
      // Contingencia (plan 1.5): una falla del modelo no es una respuesta ambigua; no cambia nada.
      return { ok: false, status: 503, error: "No pude interpretar la respuesta del proveedor. No cambió nada; vuelve a revisar en un momento." };
    }
    if (e instanceof Conflicto) {
      return { ok: false, status: 409, error: "La obra cambió durante la revisión. Vuelve a revisar." };
    }
    throw e;
  }
  return { ok: true, consultas, compromisos, propuestas };
}
