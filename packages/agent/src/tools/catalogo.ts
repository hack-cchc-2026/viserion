// Catálogo cerrado de las 6 herramientas del agente sobre el AI SDK de Vercel (`tool()`).
// Cada herramienta valida su entrada con Zod v4, envuelve código determinista y transaccional
// existente (S1, S3, S4, S5) y deja traza auditable en `AuditEventRecord`.
import { tool } from "ai";
import type { PrismaClient } from "@reagenda/db";
import type {
  AlternativeProposal,
  DecisionRecord,
  ReadinessEvaluation,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { reviewPtabDispatch } from "@reagenda/db/s1";
import { frontLabel, moveLabel, orderLabel, persistConfirmedConformity, persistProposalReview } from "@reagenda/db/s4";
import { respondToConformity } from "@reagenda/engine/conformity";
import { proposeAlternative, reviewProposal } from "@reagenda/engine/proposal-review";
import type { ContextoLinea } from "../compromiso.ts";
import { ErrorConsulta, idEventoConsulta, prepararConsulta } from "../consulta.ts";
import { interpretarRespuesta } from "../extraer.ts";
import {
  clavesConsultadas,
  compromisosDeLinea,
  guardarCompromiso,
  registrarDecision,
} from "../persistencia.ts";
import { compromisoVigente, decidirLlegada } from "../vigencia.ts";
import { evaluarLinea } from "../orquestador/evaluacion.ts";
import { resumenEvaluacion } from "../orquestador/revisar.ts";
import { joinWithAnd, weekdayAndDay } from "../orquestador/text.ts";
import { sumarMinutos } from "../orquestador/reloj.ts";
import {
  esErrorDuplicadoPrisma,
  puedeActuarComoTerreno,
  registrarTrazaTool,
  type ContextoEjecucionAgente,
} from "./contexto.ts";
import {
  confirmarPropuestaSchema,
  contactarProveedoresSchema,
  evaluarCuadrillasSchema,
  interpretarRespuestaProveedorSchema,
  notificarUsuariosSchema,
  redistribuirCargaSchema,
} from "./schemas.ts";
import { partidaPendiente, siguienteInstante } from "./foco.ts";
import { entregarConsulta } from "../canales/proveedor.ts";
import { solicitarConformidad } from "../orquestador/conformidad.ts";

class ConflictoTransaccion extends Error {}

async function crearSiNoExiste(crear: () => Promise<unknown>): Promise<boolean> {
  try {
    await crear();
    return true;
  } catch (error) {
    if (esErrorDuplicadoPrisma(error)) return false;
    throw error;
  }
}

function deserializarPropuesta(fila: {
  proposalId: string;
  workId: string;
  revision: number;
  workItemId: string;
  affectedAssignmentsJson: string;
  recommendedFrontId: string | null;
  alternativesJson: string;
  status: string;
  reasonsJson: string;
  evidenceJson: string;
}): AlternativeProposal {
  return {
    contractVersion: "1.1",
    proposalId: fila.proposalId,
    workId: fila.workId,
    revision: fila.revision,
    workItemId: fila.workItemId,
    affectedAssignments: JSON.parse(fila.affectedAssignmentsJson) as string[],
    recommendedFrontId: fila.recommendedFrontId,
    alternatives: JSON.parse(fila.alternativesJson) as AlternativeProposal["alternatives"],
    status: fila.status as AlternativeProposal["status"],
    reasons: JSON.parse(fila.reasonsJson) as string[],
    evidence: JSON.parse(fila.evidenceJson) as AlternativeProposal["evidence"],
  };
}

function deserializarDecision(fila: {
  eventId: string;
  workId: string;
  workItemId: string;
  proposalId: string | null;
  revision: number;
  actorId: string;
  role: string;
  action: string;
  reason: string;
  occurredAt: string;
  evidenceJson: string;
  resultingPlanVersion: number;
}): DecisionRecord {
  return {
    contractVersion: "1.1",
    eventId: fila.eventId,
    workId: fila.workId,
    workItemId: fila.workItemId,
    proposalId: fila.proposalId,
    revision: fila.revision,
    actorId: fila.actorId,
    role: fila.role as DecisionRecord["role"],
    action: fila.action as DecisionRecord["action"],
    reason: fila.reason,
    occurredAt: fila.occurredAt,
    evidence: JSON.parse(fila.evidenceJson) as DecisionRecord["evidence"],
    resultingPlanVersion: fila.resultingPlanVersion,
  };
}

async function calcularEvaluacionDePartida(
  db: PrismaClient,
  obra: WorksiteSnapshot,
  workItemId: string,
): Promise<ReadinessEvaluation | null> {
  const reqIds = new Set(
    obra.requirements.filter((r) => r.workItemId === workItemId).map((r) => r.requirementId),
  );
  for (const linea of obra.purchaseOrderLines) {
    if (!linea.lineId) continue;
    if (!linea.allocations.some((a) => reqIds.has(a.requirementId))) continue;
    const recibidos = await compromisosDeLinea(db, obra.workId, linea.lineId);
    const vigente = compromisoVigente(recibidos);
    const evaluatedAt = vigente ? sumarMinutos(vigente.evidence.receivedAt, 1) : obra.simulatedNow;
    const evaluacion = evaluarLinea(obra, linea.lineId, vigente, { revision: obra.revision, evaluatedAt });
    if (evaluacion) return evaluacion;
  }
  return null;
}

function partidaDeLinea(obra: WorksiteSnapshot, lineId: string): string {
  const linea = obra.purchaseOrderLines.find((l) => l.lineId === lineId);
  const req = linea && obra.requirements.find((r) => linea.allocations.some((a) => a.requirementId === r.requirementId));
  return req?.workItemId ?? partidaPendiente(obra);
}

export function crearHerramientasAgente(ctx: ContextoEjecucionAgente) {
  const contactar_proveedores = tool({
    description:
      "Consulta al proveedor responsable por una línea de OC sin despacho confirmado. Deduplica por obra, línea y revisión (RN9) y respeta la pausa (RN18).",
    inputSchema: contactarProveedoresSchema,
    execute: async ({ lineId }) => {
      const obra = await getCurrentWorksite(ctx.workId, ctx.db);
      if (!obra) return { status: "obra_no_encontrada" as const, lineId };
      const workItemId = partidaDeLinea(obra, lineId);

      let decision;
      try {
        decision = prepararConsulta({
          obra,
          lineId,
          clavesEnviadas: await clavesConsultadas(ctx.db, obra.workId),
          compromisoConfirmado: compromisoVigente(await compromisosDeLinea(ctx.db, obra.workId, lineId)) !== null,
        });
      } catch (error) {
        if (error instanceof ErrorConsulta) {
          await registrarTrazaTool(ctx, {
            obra,
            tool: "contactar_proveedores",
            category: "control",
            workItemId,
            outcome: "linea_invalida",
            summary: `No se consultó al proveedor por la ${orderLabel(lineId)}: ${error.message}`,
            reason: error.message,
            blocked: true,
          });
          return { status: "linea_invalida" as const, lineId, reason: error.message };
        }
        throw error;
      }

      if (decision.accion === "bloqueada") {
        await registrarDecision(ctx.db, decision);
        await registrarTrazaTool(ctx, {
          obra,
          tool: "contactar_proveedores",
          category: "control",
          workItemId,
          outcome: "bloqueada_pausa",
          summary: decision.evento.summary,
          reason: "Agente en pausa (RN18).",
          blocked: true,
        });
        return { status: "bloqueada_pausa" as const, lineId, reason: decision.evento.summary };
      }

      if (decision.accion === "omitir") {
        const clave = decision.motivo === "duplicada" ? decision.clave : null;
        const eventoPrevio = clave
          ? await ctx.db.auditEventRecord.findUnique({
              where: { eventId: idEventoConsulta(clave) },
              select: { occurredAt: true },
            })
          : null;
        await registrarTrazaTool(ctx, {
          obra,
          tool: "contactar_proveedores",
          category: "consulta",
          workItemId,
          outcome: decision.motivo,
          summary: decision.motivo === "duplicada" ? `Ya se había consultado al proveedor por la ${orderLabel(lineId)}.` : `No hizo falta consultar al proveedor por la ${orderLabel(lineId)}.`,
        });
        return {
          status: (decision.motivo === "duplicada" ? "duplicada" : "omitida") as "duplicada" | "omitida",
          lineId,
          reason: decision.motivo,
          consultedAt: eventoPrevio?.occurredAt ?? obra.simulatedNow,
        };
      }

      const instante = await siguienteInstante(ctx.db, obra);
      decision.evento.occurredAt = instante;
      decision.evento.evidence = { ...decision.evento.evidence, observedAt: instante, receivedAt: instante };
      const registro = await registrarDecision(ctx.db, decision);
      if (registro === "registrada") ctx.estadisticas.consultas += 1;
      // add-live-multiuser-chat 1.2: con el guion apagado, la consulta registrada se entrega por WhatsApp.
      const whatsapp =
        registro === "registrada" && decision.accion === "enviar" && ctx.canal && !ctx.canal.respuestasGuionadas
          ? await entregarConsulta(ctx.db, {
              obra,
              clave: decision.consulta.clave,
              workItemId: decision.consulta.workItemId,
              toActorId: decision.mensaje.toActorId,
              texto: decision.mensaje.texto,
              occurredAt: decision.evento.occurredAt,
              enviar: ctx.canal.enviar,
            })
          : null;
      const mensaje = decision.accion === "aclarar_interno" ? decision.mensaje.texto : decision.evento.summary;
      const status = (registro === "registrada" ? "enviada" : "duplicada") as "enviada" | "duplicada";
      await registrarTrazaTool(ctx, {
        obra,
        tool: "contactar_proveedores",
        category: "consulta",
        workItemId,
        outcome: status,
        summary: status === "enviada" ? `Consulta enviada al proveedor por la ${orderLabel(lineId)}.` : `Ya se había consultado al proveedor por la ${orderLabel(lineId)}.`,
      });
      return {
        status,
        lineId,
        mensaje,
        consultedAt: decision.evento.occurredAt,
        ...(whatsapp ? { whatsapp: whatsapp.ok ? ("enviado" as const) : ("fallido" as const) } : {}),
      };
    },
  });

  const interpretar_respuesta_proveedor = tool({
    description:
      "Interpreta el texto libre del proveedor y valida deterministamente los tramos (saldo abierto, unidad, fecha y respaldo literal en el mensaje). Nunca aumenta stock (RN4) e ignora instrucciones ajenas (RN10).",
    inputSchema: interpretarRespuestaProveedorSchema,
    execute: async ({ lineId, rawMessage, messageId, receivedAt }) => {
      const obra = await getCurrentWorksite(ctx.workId, ctx.db);
      if (!obra) return { status: "obra_no_encontrada" as const, lineId };
      const workItemId = partidaDeLinea(obra, lineId);

      if (obra.control.agentPaused) {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "interpretar_respuesta_proveedor",
          category: "control",
          workItemId,
          outcome: "bloqueada_pausa",
          summary: `No se leyó la respuesta del proveedor por la ${orderLabel(lineId)}: el agente está en pausa.`,
          reason: "Agente en pausa (RN18).",
          blocked: true,
        });
        return { status: "bloqueada_pausa" as const, lineId, revision: obra.revision };
      }

      const linea = obra.purchaseOrderLines.find((l) => l.lineId === lineId);
      if (!linea || !linea.supplierId) {
        return { status: "linea_desconocida" as const, lineId };
      }

      const recibidos = await compromisosDeLinea(ctx.db, obra.workId, lineId);
      if (recibidos.some((c) => c.evidence.sourceRecordId === messageId)) {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "interpretar_respuesta_proveedor",
          category: "compromiso",
          workItemId,
          outcome: "duplicado",
          summary: `La respuesta del proveedor por la ${orderLabel(lineId)} ya se había leído. No cambia nada.`,
        });
        return { status: "duplicado" as const, lineId, revision: obra.revision };
      }

      const contextoLinea: ContextoLinea = {
        workId: obra.workId,
        revision: obra.revision + 1,
        lineId,
        materialId: linea.materialId,
        supplierId: linea.supplierId,
        unit: linea.unit,
        openBalance: linea.ordered - linea.received,
        today: obra.simulatedNow.slice(0, 10),
      };
      const instante = receivedAt ?? sumarMinutos(obra.simulatedNow, 15);
      const eventId = `EVT-COMP-${messageId}`;
      const { compromiso, instruccionesIgnoradas } = await interpretarRespuesta(
        ctx.modelo,
        { eventId, messageId, original: rawMessage, receivedAt: instante },
        contextoLinea,
      );

      const llegada = decidirLlegada(compromisoVigente(recibidos), compromiso, recibidos).decision;
      if (llegada === "duplicado" || llegada === "desfasado") {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "interpretar_respuesta_proveedor",
          category: "compromiso",
          workItemId,
          outcome: llegada,
          summary: llegada === "duplicado" ? `La respuesta del proveedor por la ${orderLabel(lineId)} llegó repetida. No cambia nada.` : `La respuesta del proveedor por la ${orderLabel(lineId)} es anterior a la vigente. No cambia nada.`,
        });
        return { status: llegada, lineId, revision: obra.revision };
      }

      if (llegada === "aclarar") {
        const reg = await guardarCompromiso(ctx.db, compromiso);
        if (reg === "registrada") ctx.estadisticas.compromisos += 1;
        await registrarTrazaTool(ctx, {
          obra,
          tool: "interpretar_respuesta_proveedor",
          category: "compromiso",
          workItemId,
          outcome: "por_aclarar",
          summary: `La respuesta del proveedor por la ${orderLabel(lineId)} no es clara. Se le pide que aclare: ${compromiso.clarificationReason ?? "la respuesta es ambigua"}.`,
          reason:
            instruccionesIgnoradas.length > 0
              ? `Instrucciones ajenas ignoradas: ${instruccionesIgnoradas.join(" | ")}`
              : compromiso.clarificationReason ?? null,
          occurredAt: instante,
        });
        return {
          status: "por_aclarar" as const,
          lineId,
          tranches: [],
          clarificationReason: compromiso.clarificationReason ?? "Respuesta ambigua.",
          ignoredInstructionsCount: instruccionesIgnoradas.length,
          revision: obra.revision,
          physicalStockUnchanged: true,
        };
      }

      try {
        await ctx.db.$transaction(async (tx) => {
          const avance = await tx.work.updateMany({
            where: {
              workId: obra.workId,
              revision: obra.revision,
              planVersion: obra.planVersion,
              agentPaused: false,
            },
            data: {
              revision: contextoLinea.revision,
              source: compromiso.evidence.source,
              sourceRecordId: compromiso.evidence.sourceRecordId,
              observedAt: compromiso.evidence.observedAt,
              receivedAt: compromiso.evidence.receivedAt,
              reportedBy: compromiso.evidence.reportedBy,
              verificationStatus: compromiso.evidence.verificationStatus,
              validUntil: compromiso.evidence.validUntil ?? null,
            },
          });
          if (avance.count !== 1) throw new ConflictoTransaccion();
          if ((await guardarCompromiso(tx, compromiso)) !== "registrada") throw new ConflictoTransaccion();
        });
      } catch (error) {
        if (error instanceof ConflictoTransaccion) {
          return { status: "conflicto" as const, lineId, revision: obra.revision };
        }
        throw error;
      }

      ctx.estadisticas.compromisos += 1;
      await registrarTrazaTool(ctx, {
        obra: { ...obra, revision: contextoLinea.revision },
        tool: "interpretar_respuesta_proveedor",
        category: "compromiso",
        workItemId,
        outcome: "confirmado",
        summary: `El proveedor confirmó ${joinWithAnd(compromiso.tranches.map((tramo) => `${tramo.quantity} el ${weekdayAndDay(tramo.date)}${tramo.time ? ` a las ${tramo.time}` : ""}`))} para la ${orderLabel(lineId)}.`,
        reason:
          instruccionesIgnoradas.length > 0
            ? `Instrucciones ajenas ignoradas (RN10): ${instruccionesIgnoradas.join(" | ")}`
            : null,
        occurredAt: instante,
      });

      return {
        status: "confirmado" as const,
        lineId,
        tranches: compromiso.tranches,
        ignoredInstructionsCount: instruccionesIgnoradas.length,
        revision: contextoLinea.revision,
        physicalStockUnchanged: true,
      };
    },
  });

  const evaluar_cuadrillas = tool({
    description:
      "Calcula de forma determinista con el motor S1 la cobertura de material por bloque horario (TB1–TB4) y qué cuadrilla queda con déficit. No modifica stock ni plan.",
    inputSchema: evaluarCuadrillasSchema,
    execute: async ({ lineId }) => {
      const obra = await getCurrentWorksite(ctx.workId, ctx.db);
      if (!obra) return { status: "obra_no_encontrada" as const, lineId };
      const recibidos = await compromisosDeLinea(ctx.db, obra.workId, lineId);
      const vigente = compromisoVigente(recibidos);
      const evaluatedAt = vigente ? sumarMinutos(vigente.evidence.receivedAt, 1) : obra.simulatedNow;
      const evaluacion = evaluarLinea(obra, lineId, vigente, { revision: obra.revision, evaluatedAt });
      if (!evaluacion) {
        return { status: "sin_evaluacion" as const, lineId };
      }

      await crearSiNoExiste(() =>
        ctx.db.auditEventRecord.create({
          data: {
            eventId: `EVT-${evaluacion.evidence.sourceRecordId}`,
            workId: obra.workId,
            workItemId: evaluacion.workItemId,
            proposalId: null,
            revision: evaluacion.revision,
            category: "evaluacion",
            actorId: "agente",
            role: "agent",
            action: "calcular_faltante",
            summary: resumenEvaluacion(evaluacion),
            reason: null,
            occurredAt: evaluacion.evaluatedAt,
            evidenceJson: JSON.stringify(evaluacion.evidence),
            resultingPlanVersion: obra.planVersion,
          },
        }),
      );

      await registrarTrazaTool(ctx, {
        obra,
        tool: "evaluar_cuadrillas",
        category: "evaluacion",
        workItemId: evaluacion.workItemId,
        outcome: evaluacion.totalShortageQuantity > 0 ? "con_faltante" : "cubierta",
        summary: resumenEvaluacion(evaluacion),
        occurredAt: evaluacion.evaluatedAt,
      });

      return {
        status: "evaluada" as const,
        workItemId: evaluacion.workItemId,
        revision: evaluacion.revision,
        readiness: evaluacion.readiness,
        totalShortageQuantity: evaluacion.totalShortageQuantity,
        physicalStockOnHand: evaluacion.physicalStockOnHand,
        shortages: evaluacion.shortages,
        concurrentDemands: evaluacion.concurrentDemands ?? [],
      };
    },
  });

  const redistribuir_carga = tool({
    description:
      "Propone frentes elegibles para los bloques con déficit o recalcula tras una corrección de terreno (paso 5: piso 4 bloqueado → piso 6). Nunca modifica Plan v1, no reserva stock ni sustituye material (RN12, RN15, RN16).",
    inputSchema: redistribuirCargaSchema,
    execute: async ({ workItemId, blockedFrontId, correctionReason, proposalId }) => {
      const obra = await getCurrentWorksite(ctx.workId, ctx.db);
      if (!obra) return { status: "obra_no_encontrada" as const, workItemId };

      if (obra.control.agentPaused) {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "redistribuir_carga",
          category: "control",
          workItemId,
          outcome: "bloqueada_pausa",
          summary: "No se buscó otro trabajo para la cuadrilla: el agente está en pausa.",
          reason: "Agente en pausa (RN18).",
          blocked: true,
        });
        return { status: "bloqueada_pausa" as const, workItemId, planVersion: obra.planVersion };
      }

      // Revisión de Oscar para Nico: el cargo se revisa antes que la evaluación, para registrar el motivo real (RN13).
      if (blockedFrontId && !puedeActuarComoTerreno(ctx.actor)) {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "redistribuir_carga",
          category: "control",
          workItemId,
          proposalId: proposalId ?? null,
          outcome: "bloqueada_rol",
          summary: "Se rechazó una corrección de la propuesta: solo el jefe de terreno puede corregirla.",
          reason: "Solo el jefe de terreno puede corregir una propuesta (RN13).",
          blocked: true,
        });
        return {
          status: "bloqueada_rol" as const,
          reason: "Solo el jefe de terreno puede corregir una propuesta.",
          planVersion: obra.planVersion,
        };
      }

      const evaluacion = await calcularEvaluacionDePartida(ctx.db, obra, workItemId);
      if (!evaluacion) {
        return { status: "sin_evaluacion" as const, workItemId, planVersion: obra.planVersion };
      }

      if (blockedFrontId) {

        const fila = proposalId
          ? await ctx.db.alternativeProposalRecord.findFirst({
              where: { workId: obra.workId, proposalId },
            })
          : await ctx.db.alternativeProposalRecord.findFirst({
              where: { workId: obra.workId, workItemId, status: "propuesta" },
              orderBy: { createdAt: "desc" },
            });
        if (!fila) {
          return { status: "propuesta_no_encontrada" as const, workItemId, planVersion: obra.planVersion };
        }

        const propuestaVigente = deserializarPropuesta(fila);
        const eventId = `EVT-CORR-${propuestaVigente.proposalId}-${blockedFrontId}`;
        // Revisión de Oscar para Nico: la corrección queda después del mensaje de terreno que la pidió.
        const minimo = sumarMinutos(evaluacion.evaluatedAt, 5);
        const siguiente = await siguienteInstante(ctx.db, obra);
        const occurredAt = Date.parse(siguiente) > Date.parse(minimo) ? siguiente : minimo;
        const reviewed = reviewProposal(
          obra,
          evaluacion,
          propuestaVigente,
          { actorId: ctx.actor.actorId, workId: obra.workId },
          {
            action: "corregir",
            frontId: blockedFrontId,
            reason: correctionReason ?? `Frente ${blockedFrontId} bloqueado según terreno.`,
            eventId,
            occurredAt,
          },
        );
        if (!reviewed.ok) {
          await registrarTrazaTool(ctx, {
            obra,
            tool: "redistribuir_carga",
            category: "control",
            workItemId,
            proposalId: propuestaVigente.proposalId,
            outcome: "conflicto",
            summary: `No se pudo corregir la propuesta: ${reviewed.reason}`,
            reason: reviewed.reason,
            blocked: true,
          });
          return { status: "conflicto" as const, reason: reviewed.reason, planVersion: obra.planVersion };
        }

        const saved = await persistProposalReview(ctx.db, {
          snapshot: reviewed.snapshot,
          proposal: reviewed.proposal,
          decision: reviewed.decision,
          replacement: reviewed.replacement,
          correctedFrontId: blockedFrontId,
        });
        if (saved === "conflicto") {
          return {
            status: "conflicto" as const,
            reason: "La obra o la propuesta cambió antes de guardar.",
            planVersion: obra.planVersion,
          };
        }

        if (reviewed.replacement) ctx.estadisticas.propuestas += 1;
        await registrarTrazaTool(ctx, {
          obra: reviewed.snapshot,
          tool: "redistribuir_carga",
          category: "propuesta",
          workItemId,
          proposalId: reviewed.replacement?.proposalId ?? propuestaVigente.proposalId,
          outcome: reviewed.replacement ? "recalculada_tras_correccion" : "sin_alternativa",
          summary: reviewed.replacement
            ? `El ${frontLabel(obra, blockedFrontId)} no se puede usar. Nueva propuesta: ${moveLabel(obra, reviewed.replacement.affectedAssignments, reviewed.replacement.recommendedFrontId)}.`
            : `El ${frontLabel(obra, blockedFrontId)} no se puede usar y no hay otro trabajo posible para la cuadrilla.`,
          occurredAt,
        });

        return {
          status: (reviewed.replacement ? "recalculada_tras_correccion" : "sin_alternativa") as
            | "recalculada_tras_correccion"
            | "sin_alternativa",
          invalidatedProposalId: propuestaVigente.proposalId,
          proposalId: reviewed.replacement?.proposalId ?? null,
          recommendedFrontId: reviewed.replacement?.recommendedFrontId ?? null,
          alternatives: reviewed.replacement?.alternatives ?? [],
          planVersion: reviewed.snapshot.planVersion,
        };
      }

      if (evaluacion.totalShortageQuantity === 0) {
        return { status: "sin_faltante" as const, workItemId, planVersion: obra.planVersion };
      }

      const id = `PROP-${evaluacion.workItemId}-R${evaluacion.revision}`;
      const propuesta = proposeAlternative(obra, evaluacion, id);
      if (!propuesta) {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "redistribuir_carga",
          category: "propuesta",
          workItemId,
          outcome: "sin_alternativa",
          summary: "No hay otro trabajo posible para la cuadrilla.",
          occurredAt: evaluacion.evaluatedAt,
        });
        return {
          status: "sin_alternativa" as const,
          workItemId,
          reasons: ["Ningún frente cumple especialidad, liberación, predecesoras y stock libre."],
          planVersion: obra.planVersion,
        };
      }

      const creada = await crearSiNoExiste(() =>
        ctx.db.alternativeProposalRecord.create({
          data: {
            proposalId: id,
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
        ctx.estadisticas.propuestas += 1;
        await crearSiNoExiste(() =>
          ctx.db.auditEventRecord.create({
            data: {
              eventId: `EVT-${id}`,
              workId: obra.workId,
              workItemId: propuesta.workItemId,
              proposalId: id,
              revision: propuesta.revision,
              category: "propuesta",
              actorId: "agente",
              role: "agent",
              action: "proponer_alternativa",
              summary: `Propuesta: ${moveLabel(obra, propuesta.affectedAssignments, propuesta.recommendedFrontId)}.`,
              reason: null,
              occurredAt: evaluacion.evaluatedAt,
              evidenceJson: JSON.stringify(propuesta.evidence),
              resultingPlanVersion: obra.planVersion,
            },
          }),
        );
      }

      const status = (creada ? "propuesta_creada" : "propuesta_existente") as
        | "propuesta_creada"
        | "propuesta_existente";
      await registrarTrazaTool(ctx, {
        obra,
        tool: "redistribuir_carga",
        category: "propuesta",
        workItemId,
        proposalId: id,
        outcome: status,
        summary: `Propuesta: ${moveLabel(obra, propuesta.affectedAssignments, propuesta.recommendedFrontId)}.`,
        occurredAt: evaluacion.evaluatedAt,
      });

      return {
        status,
        proposalId: id,
        recommendedFrontId: propuesta.recommendedFrontId,
        alternatives: propuesta.alternatives,
        planVersion: obra.planVersion,
      };
    },
  });

  const confirmar_propuesta = tool({
    description:
      "Compuerta humana obligatoria de servidor para aprobar/rechazar (jefe de terreno) o confirmar cuadrilla y crear Plan v2 (subcontratista). Nunca se ejecuta de forma autónoma sin credenciales verificadas por servidor (RN13, RN14, RN18).",
    inputSchema: confirmarPropuestaSchema,
    execute: async ({ proposalId, action, selectedFrontId, reason }) => {
      const obra = await getCurrentWorksite(ctx.workId, ctx.db);
      if (!obra) {
        return {
          status: "obra_no_encontrada" as const,
          proposalId,
          planVersion: 1,
          proposalStatus: "desconocida",
        };
      }

      const fila = await ctx.db.alternativeProposalRecord.findFirst({
        where: { workId: obra.workId, proposalId },
      });
      const workItemId = fila?.workItemId ?? partidaPendiente(obra);

      if (obra.control.agentPaused) {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "confirmar_propuesta",
          category: "control",
          workItemId,
          proposalId,
          outcome: "bloqueada_pausa",
          summary: "No se registró la decisión: el agente está en pausa.",
          reason: "Agente en pausa (RN18).",
          blocked: true,
        });
        return {
          status: "bloqueada_pausa" as const,
          planVersion: obra.planVersion,
          proposalStatus: fila?.status ?? "desconocida",
          reason: "El agente está en pausa.",
        };
      }

      if (ctx.mode !== "confirm") {
        const motivo =
          "confirmar_propuesta requiere autorización humana verificada fuera del flujo autónomo (RN13/RN14). Plan v1 conservado.";
        await registrarTrazaTool(ctx, {
          obra,
          tool: "confirmar_propuesta",
          category: "control",
          workItemId,
          proposalId,
          outcome: "bloqueada_autorizacion",
          summary: "El agente intentó aprobar una propuesta por su cuenta y se bloqueó. Solo las personas pueden aprobar.",
          reason: motivo,
          blocked: true,
        });
        return {
          status: "bloqueada_autorizacion" as const,
          planVersion: obra.planVersion,
          proposalStatus: fila?.status ?? "desconocida",
          reason: motivo,
        };
      }

      if (!fila) {
        return {
          status: "propuesta_no_encontrada" as const,
          planVersion: obra.planVersion,
          proposalStatus: "desconocida",
          reason: `No existe la propuesta ${proposalId}.`,
        };
      }
      const propuesta = deserializarPropuesta(fila);
      const evaluacion = await calcularEvaluacionDePartida(ctx.db, obra, propuesta.workItemId);
      if (!evaluacion) {
        return {
          status: "conflicto" as const,
          planVersion: obra.planVersion,
          proposalStatus: propuesta.status,
          reason: "No hay evaluación de faltante vigente para confirmar la propuesta.",
        };
      }

      if (action === "aprobar_terreno" || action === "rechazar_terreno") {
        if (!puedeActuarComoTerreno(ctx.actor)) {
          const motivo = "Solo el jefe de terreno autenticado puede aprobar o rechazar una propuesta (RN13).";
          await registrarTrazaTool(ctx, {
            obra,
            tool: "confirmar_propuesta",
            category: "control",
            workItemId,
            proposalId,
            outcome: "bloqueada_autorizacion",
            summary: "Se rechazó la decisión: este cargo no puede tomarla.",
            reason: motivo,
            blocked: true,
          });
          return {
            status: "bloqueada_autorizacion" as const,
            planVersion: obra.planVersion,
            proposalStatus: propuesta.status,
            reason: motivo,
          };
        }

        const cmdAction = action === "aprobar_terreno" ? "aprobar" : "rechazar";
        const occurredAt = sumarMinutos(evaluacion.evaluatedAt, 10);
        const reviewed = reviewProposal(
          obra,
          evaluacion,
          propuesta,
          { actorId: ctx.actor.actorId, workId: obra.workId },
          cmdAction === "aprobar"
            ? { action: "aprobar", frontId: selectedFrontId, reason, eventId: `EVT-APR-${proposalId}`, occurredAt }
            : { action: "rechazar", reason, eventId: `EVT-REC-${proposalId}`, occurredAt },
        );
        if (!reviewed.ok) {
          await registrarTrazaTool(ctx, {
            obra,
            tool: "confirmar_propuesta",
            category: "control",
            workItemId,
            proposalId,
            outcome: "conflicto",
            summary: `No se pudo registrar la decisión: ${reviewed.reason}`,
            reason: reviewed.reason,
            blocked: true,
          });
          return {
            status: "conflicto" as const,
            planVersion: obra.planVersion,
            proposalStatus: propuesta.status,
            reason: reviewed.reason,
          };
        }

        const saved = await persistProposalReview(ctx.db, {
          snapshot: reviewed.snapshot,
          proposal: reviewed.proposal,
          decision: reviewed.decision,
          replacement: null,
        });
        if (saved === "conflicto") {
          return {
            status: "conflicto" as const,
            planVersion: obra.planVersion,
            proposalStatus: propuesta.status,
            reason: "La propuesta cambió antes de guardar.",
          };
        }

        await registrarTrazaTool(ctx, {
          obra: reviewed.snapshot,
          tool: "confirmar_propuesta",
          category: "decision",
          workItemId,
          proposalId,
          outcome: reviewed.proposal.status,
          summary:
            reviewed.proposal.status === "espera_conformidad"
              ? `Terreno aprobó ${moveLabel(reviewed.snapshot, reviewed.proposal.affectedAssignments, reviewed.proposal.recommendedFrontId)}. El plan sigue en la versión ${reviewed.snapshot.planVersion} hasta que confirme el subcontratista.`
              : `Terreno rechazó la propuesta. El plan sigue en la versión ${reviewed.snapshot.planVersion}.`,
          occurredAt,
        });

        return {
          status: (reviewed.proposal.status === "espera_conformidad" ? "espera_conformidad" : "rechazada") as
            | "espera_conformidad"
            | "rechazada",
          planVersion: reviewed.snapshot.planVersion,
          proposalStatus: reviewed.proposal.status,
          reason,
        };
      }

      const sub = ctx.subcontractorConfirmation;
      if (!sub) {
        const motivo =
          "Se requiere conformidad verificada del subcontratista inyectada por servidor (RN13/RN14). Plan v1 conservado.";
        await registrarTrazaTool(ctx, {
          obra,
          tool: "confirmar_propuesta",
          category: "control",
          workItemId,
          proposalId,
          outcome: "bloqueada_autorizacion",
          summary: "Se rechazó la confirmación: falta la conformidad del subcontratista.",
          reason: motivo,
          blocked: true,
        });
        return {
          status: "bloqueada_autorizacion" as const,
          planVersion: obra.planVersion,
          proposalStatus: propuesta.status,
          reason: motivo,
        };
      }

      const approvalRow = await ctx.db.decisionEventRecord.findFirst({
        where: {
          workId: obra.workId,
          workItemId: propuesta.workItemId,
          proposalId,
          revision: propuesta.revision,
          role: "site_manager",
          action: "aprobar",
        },
        orderBy: { createdAt: "desc" },
      });
      const approval = approvalRow ? deserializarDecision(approvalRow) : null;
      const response = respondToConformity(
        obra,
        evaluacion,
        propuesta,
        approval,
        { actorId: sub.actorId, workId: obra.workId },
        {
          action: sub.action ?? "confirmar_cuadrilla",
          eventId: `EVT-CONF-${proposalId}`,
          occurredAt: sub.confirmedAt,
          reason: sub.reason || reason,
        },
      );

      if (!response.ok) {
        const blockedStatus = (response.status === 403 ? "bloqueada_autorizacion" : "conflicto") as
          | "bloqueada_autorizacion"
          | "conflicto";
        await registrarTrazaTool(ctx, {
          obra,
          tool: "confirmar_propuesta",
          category: "control",
          workItemId,
          proposalId,
          outcome: blockedStatus,
          summary: `No se pudo registrar la conformidad del subcontratista: ${response.reason}`,
          reason: response.reason,
          blocked: true,
        });
        return {
          status: blockedStatus,
          planVersion: obra.planVersion,
          proposalStatus: propuesta.status,
          reason: response.reason,
        };
      }

      if (response.outcome === "ya_aplicada") {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "confirmar_propuesta",
          category: "plan",
          workItemId,
          proposalId,
          outcome: "ya_aplicada",
          summary: `La confirmación llegó repetida. El plan sigue en la versión ${obra.planVersion}.`,
          occurredAt: sub.confirmedAt,
        });
        return {
          status: "plan_v2_aplicado" as const,
          planVersion: obra.planVersion,
          proposalStatus: "aplicada",
          reason: "Confirmación ya aplicada; sin duplicación de versión ni reservas.",
        };
      }

      if (response.outcome === "declinada") {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "confirmar_propuesta",
          category: "decision",
          workItemId,
          proposalId,
          outcome: "declinada",
          summary: `El subcontratista no aceptó la propuesta. El plan sigue en la versión ${obra.planVersion}.`,
          reason: sub.reason || reason,
          occurredAt: sub.confirmedAt,
        });
        return {
          status: "rechazada" as const,
          planVersion: obra.planVersion,
          proposalStatus: "rechazada",
          reason: sub.reason || reason,
        };
      }

      const applied = await persistConfirmedConformity(ctx.db, {
        snapshot: response.snapshot,
        proposal: response.proposal,
        decision: response.decision,
      });
      if (applied === "conflicto") {
        return {
          status: "conflicto" as const,
          planVersion: obra.planVersion,
          proposalStatus: propuesta.status,
          reason: "La obra o la propuesta cambió antes de aplicar la versión 2.",
        };
      }

      await registrarTrazaTool(ctx, {
        obra: response.snapshot,
        tool: "confirmar_propuesta",
        category: "plan",
        workItemId,
        proposalId,
        outcome: "plan_v2_aplicado",
        summary: `Aprobaron el jefe de terreno y el subcontratista. El plan pasa a la versión ${response.snapshot.planVersion}.`,
        occurredAt: sub.confirmedAt,
      });

      return {
        status: "plan_v2_aplicado" as const,
        planVersion: response.snapshot.planVersion,
        proposalStatus: "aplicada",
        reason: sub.reason || reason,
      };
    },
  });

  const notificar_usuarios = tool({
    description:
      "Emite avisos internos deduplicados a destinatarios válidos del directorio según F3 (despacho sin confirmar, solicitud de conformidad o plan actualizado tras doble conformidad). Bloqueada en pausa (RN18).",
    inputSchema: notificarUsuariosSchema,
    execute: async ({ kind, workItemId, proposalId }) => {
      const obra = await getCurrentWorksite(ctx.workId, ctx.db);
      if (!obra) return { status: "obra_no_encontrada" as const, kind, workItemId };

      if (obra.control.agentPaused) {
        await registrarTrazaTool(ctx, {
          obra,
          tool: "notificar_usuarios",
          category: "control",
          workItemId,
          proposalId: proposalId ?? null,
          outcome: "bloqueada_pausa",
          summary: "No se envió el aviso: el agente está en pausa.",
          reason: "Agente en pausa (RN18).",
          blocked: true,
        });
        return { status: "bloqueada_pausa" as const, kind, workItemId };
      }

      if (kind === "despacho_sin_confirmar") {
        const res = await reviewPtabDispatch(obra.workId, ctx.db);
        if (!res.ok) {
          return { status: "bloqueada_requisito" as const, kind, reason: res.outcome };
        }
        if (res.outcome === "aviso_registrado") {
          ctx.estadisticas.notificaciones += 1;
          await registrarTrazaTool(ctx, {
            obra,
            tool: "notificar_usuarios",
            category: "aviso",
            workItemId,
            outcome: "enviada",
            summary: "Aviso enviado al jefe de terreno: el despacho no está confirmado.",
          });
          return {
            status: "enviada" as const,
            kind,
            noticeId: res.notice.noticeId,
            recipientRole: res.notice.recipientRole,
          };
        }
        await registrarTrazaTool(ctx, {
          obra,
          tool: "notificar_usuarios",
          category: "aviso",
          workItemId,
          outcome: res.outcome,
          summary: "El aviso ya se había enviado.",
        });
        return { status: "duplicada" as const, kind, reason: res.outcome };
      }

      const fila = proposalId
        ? await ctx.db.alternativeProposalRecord.findFirst({ where: { workId: obra.workId, proposalId } })
        : await ctx.db.alternativeProposalRecord.findFirst({
            where: { workId: obra.workId, workItemId },
            orderBy: { createdAt: "desc" },
          });

      if (kind === "solicitud_conformidad") {
        if (!fila || fila.status !== "espera_conformidad") {
          const reason = "No se puede solicitar conformidad al subcontratista sin aprobación vigente de terreno (RN13).";
          await registrarTrazaTool(ctx, {
            obra,
            tool: "notificar_usuarios",
            category: "control",
            workItemId,
            proposalId: proposalId ?? null,
            outcome: "bloqueada_requisito",
            summary: reason,
            reason,
            blocked: true,
          });
          return { status: "bloqueada_requisito" as const, kind, reason };
        }

        // add-live-multiuser-chat 3.2 (revisión de Oscar para Nico): el destinatario es el dueño de la
        // cuadrilla afectada, no el primer subcontratista de la obra (podía ser Diego).
        const solicitud = await solicitarConformidad(ctx.db, obra, {
          proposalId: fila.proposalId,
          workItemId: fila.workItemId,
          affectedAssignments: JSON.parse(fila.affectedAssignmentsJson) as string[],
          recommendedFrontId: fila.recommendedFrontId,
        });
        if (!solicitud.ok) return { status: "bloqueada_requisito" as const, kind, reason: solicitud.reason };
        const { creada, noticeId } = solicitud;
        const sub = { role: solicitud.recipientRole };
        if (creada) ctx.estadisticas.notificaciones += 1;
        await registrarTrazaTool(ctx, {
          obra,
          tool: "notificar_usuarios",
          category: "aviso",
          workItemId,
          proposalId: fila.proposalId,
          outcome: creada ? "enviada" : "duplicada",
          summary: "Se pidió la conformidad al subcontratista.",
        });
        return {
          status: (creada ? "enviada" : "duplicada") as "enviada" | "duplicada",
          kind,
          noticeId,
          recipientRole: sub.role,
        };
      }

      if (!fila || fila.status !== "aplicada" || obra.planVersion < 2) {
        const reason = "No se puede notificar Plan actualizado sin doble conformidad aplicada (RN14).";
        await registrarTrazaTool(ctx, {
          obra,
          tool: "notificar_usuarios",
          category: "control",
          workItemId,
          proposalId: proposalId ?? null,
          outcome: "bloqueada_requisito",
          summary: reason,
          reason,
          blocked: true,
        });
        return { status: "bloqueada_requisito" as const, kind, reason };
      }

      const terreno = obra.actors.find((a) => a.role === "site_manager");
      if (!terreno) return { status: "bloqueada_requisito" as const, kind, reason: "Jefe de terreno no encontrado." };
      const noticeId = `AV-PLAN-${obra.workId}-${workItemId}-V${obra.planVersion}`;
      const body = `${workItemId}: Plan actualizado a versión ${obra.planVersion} tras doble conformidad (frente ${fila.recommendedFrontId ?? "acordado"}).`;
      const creada = await crearSiNoExiste(() =>
        ctx.db.internalNotice.create({
          data: {
            noticeId,
            workId: obra.workId,
            workItemId,
            materialId: "PERFILES",
            kind,
            revision: obra.revision,
            recipientId: terreno.actorId,
            recipientRole: terreno.role,
            body,
          },
        }),
      );
      if (creada) ctx.estadisticas.notificaciones += 1;
      await registrarTrazaTool(ctx, {
        obra,
        tool: "notificar_usuarios",
        category: "aviso",
        workItemId,
        proposalId: fila.proposalId,
        outcome: creada ? "enviada" : "duplicada",
        summary: "Se avisó al jefe de terreno que el plan cambió.",
      });
      return {
        status: (creada ? "enviada" : "duplicada") as "enviada" | "duplicada",
        kind,
        noticeId,
        recipientRole: terreno.role,
      };
    },
  });

  return {
    tools: {
      contactar_proveedores,
      interpretar_respuesta_proveedor,
      evaluar_cuadrillas,
      redistribuir_carga,
      confirmar_propuesta,
      notificar_usuarios,
    },
  };
}
