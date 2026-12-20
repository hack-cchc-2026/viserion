// «Revisar ahora» (POST /api/reviews): orquestador del flujo fijo S3 → S1 → S4 sobre SQLite.
// Requisitos «Consulta anticipada» e «Interpretación de compromisos» de supply-confirmation;
// tarea 2.1 de coordinate-material-shortage. Comprueba pausa, revisión y vigencia antes de actuar.
// Idempotente: revisar dos veces no repite consulta, respuesta, cuenta ni propuesta.
import type { PrismaClient } from "@reagenda/db";
import { reviewPtabDispatch } from "@reagenda/db/s1";
import { moveLabel } from "@reagenda/db/s4";
import type { AuditEvent, CanonicalRole, ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { proposeAlternative } from "@reagenda/engine/proposal-review";
import type { ContextoLinea } from "../compromiso.ts";
import { ErrorConsulta, claveConsulta as claveConsultaRevision, idEventoConsulta, prepararConsulta } from "../consulta.ts";
import { ErrorModelo, interpretarRespuesta, type ModeloLenguaje } from "../extraer.ts";
import { clavesConsultadas, compromisosDeLinea, guardarCompromiso, registrarDecision } from "../persistencia.ts";
import { compromisoVigente, decidirLlegada } from "../vigencia.ts";
import { evaluarLinea } from "./evaluacion.ts";
import { respuestaGuionada } from "./guion.ts";
import { canalProveedorDesdeEntorno, entregarConsulta, type CanalProveedor } from "../canales/proveedor.ts";
import { sumarMinutos } from "./reloj.ts";
import { ejecutarAgenteConHerramientas, type CorredorHerramientas } from "../tools/ejecutor.ts";
import { esPrincipalAnalisisDiario, type ActorEjecucionAgente, type NombreHerramienta, type RegistroInvocacionTool } from "../tools/contexto.ts";
import type { ReviewState } from "./sincronizar.ts";

export type ActorRevision = ActorEjecucionAgente & { workId: string };

export type ResultadoRevision =
  | {
      ok: true;
      consultas: number;
      compromisos: number;
      propuestas: number;
      traza?: RegistroInvocacionTool[];
      respuestaTexto?: string;
    }
  | { ok: false; status: 403 | 404 | 409 | 503; error: string };

const ROLES_QUE_REVISAN: readonly CanonicalRole[] = ["admin", "site_manager"];

const puedeRevisar = (actor: ActorRevision, usarHerramientas: boolean, runner?: CorredorHerramientas) =>
  esPrincipalAnalisisDiario(actor)
    ? usarHerramientas || runner !== undefined
    : ROLES_QUE_REVISAN.includes(actor.role);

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
  {
    evidence,
    reason = null,
    ...e
  }: Pick<AuditEvent, "eventId" | "workItemId" | "proposalId" | "revision" | "category" | "action" | "summary" | "occurredAt" | "evidence"> & {
    reason?: string | null;
  },
) {
  return { ...e, workId: obra.workId, actorId: "agente", role: "agent", reason, evidenceJson: JSON.stringify(evidence), resultingPlanVersion: obra.planVersion };
}

async function procesarRespuesta(
  db: PrismaClient,
  modelo: ModeloLenguaje,
  obra: WorksiteSnapshot,
  lineId: string,
  consultadaEn: string,
  respuestasGuionadas: boolean,
): Promise<"guardado" | "sin_cambio"> {
  const linea = obra.purchaseOrderLines.find((l) => l.lineId === lineId)!;
  // Sin guion la respuesta llega por WhatsApp (procesarRespuestaProveedor); aquí no hay nada que leer.
  const guion = respuestasGuionadas ? respuestaGuionada(obra.workId, lineId, linea.supplierId) : null;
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
    modelo,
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

export async function evaluarYProponer(db: PrismaClient, workId: string, lineId: string): Promise<number> {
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
          summary: `Propuesta: ${moveLabel(obra, propuesta.affectedAssignments, propuesta.recommendedFrontId)}.`,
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

function construirPromptRevision(
  obra: WorksiteSnapshot,
  pendientes: Array<{ lineId: string; workItemId: string; guion?: { messageId: string; texto: string; receivedAt: string } }>,
): string {
  const lineasTexto = pendientes
    .map((p) =>
      p.guion
        ? `- Línea ${p.lineId} (partida ${p.workItemId}). Respuesta recibida del proveedor (messageId=${p.guion.messageId}, receivedAt=${p.guion.receivedAt}):\n<mensaje>\n${p.guion.texto}\n</mensaje>`
        : `- Línea ${p.lineId} (partida ${p.workItemId}). Sin respuesta del proveedor todavía: solo consúltalo; no evalúes ni propongas hasta que responda.`,
    )
    .join("\n");

  return [
    `Ejecuta la revisión preventiva de la obra ${obra.workId} (revisión ${obra.revision}, plan v${obra.planVersion}, reloj ${obra.simulatedNow}).`,
    "Agrupa las herramientas en etapas seguras para minimizar llamadas:",
    "Etapa 1 (pueden ir juntas en el mismo turno): notificar_usuarios (kind='despacho_sin_confirmar') y contactar_proveedores.",
    "Etapa 2 (en un turno separado tras la etapa 1): si hay un mensaje del proveedor en <mensaje>, pásalo literalmente a interpretar_respuesta_proveedor.",
    "Etapa 3 (tras recibir el resultado de interpretar_respuesta_proveedor): invoca evaluar_cuadrillas y, si hay déficit, redistribuir_carga (pueden ir juntas en el mismo turno cuando el compromiso confirmado deja faltante).",
    "Nunca invoques interpretar_respuesta_proveedor en paralelo con evaluar_cuadrillas ni redistribuir_carga.",
    "Nunca invoques confirmar_propuesta durante una revisión autónoma.",
    "",
    "Líneas pendientes:",
    lineasTexto,
  ].join("\n");
}

export async function revisarObra({
  db,
  modelo,
  actor,
  usarHerramientas = false,
  runner,
  revisionApi,
  respuestasGuionadas = false,
  enviar = canalProveedorDesdeEntorno().enviar,
  alAvanzar,
}: {
  db: PrismaClient;
  modelo: ModeloLenguaje;
  actor: ActorRevision;
  usarHerramientas?: boolean;
  runner?: CorredorHerramientas;
  revisionApi?: ReviewState;
  /** add-live-multiuser-chat 4b: el guion de Rosa solo se usa si se pide explícitamente. */
  respuestasGuionadas?: boolean;
  enviar?: CanalProveedor["enviar"];
  /** present-site-manager-briefing 2.2: avisa cada herramienta usada durante la revisión. */
  alAvanzar?: (herramienta: NombreHerramienta) => void;
}): Promise<ResultadoRevision> {
  const canal: CanalProveedor = { respuestasGuionadas, enviar };
  if (!puedeRevisar(actor, usarHerramientas, runner)) return { ok: false, status: 403, error: "Tu cargo no puede revisar la obra." };
  const inicial = await getCurrentWorksite(actor.workId, db);
  if (!inicial) return { ok: false, status: 404, error: `La obra ${actor.workId} aún no ha sido cargada.` };

  if (usarHerramientas || runner) {
    if (inicial.control.agentPaused) {
      const primeraLinea = inicial.purchaseOrderLines.find((l) => l.lineId && l.ordered - l.received > 0);
      if (primeraLinea?.lineId) {
        try {
          const decision = prepararConsulta({
            obra: inicial,
            lineId: primeraLinea.lineId,
            clavesEnviadas: await clavesConsultadas(db, inicial.workId),
            compromisoConfirmado: false,
          });
          if (decision.accion === "bloqueada") await registrarDecision(db, decision);
        } catch (e) {
          if (!(e instanceof ErrorConsulta)) throw e;
        }
      }
      return { ok: false, status: 409, error: "El agente está en pausa. No se envió nada y quedó registrado." };
    }

    const pendientes: Array<{
      lineId: string;
      workItemId: string;
      guion?: { messageId: string; texto: string; receivedAt: string };
    }> = [];
    const claves = await clavesConsultadas(db, inicial.workId);
    for (const linea of inicial.purchaseOrderLines) {
      if (!linea.lineId || linea.ordered - linea.received <= 0) continue;
      const req = inicial.requirements.find((r) => linea.allocations.some((a) => a.requirementId === r.requirementId));
      const workItemId = req?.workItemId ?? "P-TAB";
      const recibidos = await compromisosDeLinea(db, inicial.workId, linea.lineId);
      const guion = respuestasGuionadas ? respuestaGuionada(inicial.workId, linea.lineId, linea.supplierId) : null;
      const yaConsultada = claves.has(claveConsultaRevision(inicial.workId, linea.lineId, inicial.revision));
      // Sin guion, una línea ya consultada espera la respuesta real: no se vuelve a llamar al modelo.
      if (!guion && yaConsultada) continue;
      const yaProcesado =
        compromisoVigente(recibidos) !== null ||
        (guion ? recibidos.some((c) => c.evidence.sourceRecordId === guion.messageId) : false);
      if (yaProcesado && (yaConsultada || recibidos.length > 0)) continue;
      pendientes.push({
        lineId: linea.lineId,
        workItemId,
        guion: guion
          ? {
              messageId: guion.messageId,
              texto: guion.texto,
              receivedAt: sumarMinutos(inicial.simulatedNow, guion.minutosDespues),
            }
          : undefined,
      });
    }

    if (pendientes.length === 0) {
      return { ok: true, consultas: 0, compromisos: 0, propuestas: 0, traza: [] };
    }

    const res = await ejecutarAgenteConHerramientas({
      db,
      modelo,
      actor,
      mode: "review",
      detenerAlProponer: true,
      promptUsuario: construirPromptRevision(inicial, pendientes),
      runner,
      canal,
      revisionApi,
      // Sin respuesta que leer, el agente solo avisa y consulta: no evalúa ni propone (spec supplier-messaging, «Sin guion»).
      herramientasPermitidas: pendientes.some((p) => p.guion) ? undefined : ["notificar_usuarios", "contactar_proveedores"],
      alAvanzar,
    });
    if (!res.ok) return { ok: false, status: res.status, error: res.error };

    let propuestasExtra = 0;
    for (const p of revisionApi ? [] : pendientes) {
      propuestasExtra += await evaluarYProponer(db, inicial.workId, p.lineId);
    }

    // En «Revisar ahora» el chat ya muestra aviso, consulta, respuesta, cuenta y propuesta.
    // La traza detallada de herramientas queda en la auditoría de administración (/admin);
    // solo se publica un aviso en el chat si alguna compuerta bloqueó una acción.
    const bloqueadas = res.traza.filter((t) => t.blocked);
    if (bloqueadas.length > 0) {
      const obraFinal = (await getCurrentWorksite(inicial.workId, db)) ?? inicial;
      const occurredAt = sumarMinutos(bloqueadas[bloqueadas.length - 1].occurredAt, 1);
      const eventId = `EVT-REV-BLOCK-${obraFinal.workId}-R${obraFinal.revision}`;
      await crearSiNoExiste(() =>
        db.auditEventRecord.create({
          data: eventoAgente(obraFinal, {
            eventId,
            workItemId: pendientes[0].workItemId,
            proposalId: null,
            revision: obraFinal.revision,
            category: "control",
            action: "respuesta_agente",
            summary:
              "Bloqueé una acción que requiere confirmación humana. El plan vigente no cambió y quedó registrado en auditoría.",
            reason: null,
            occurredAt,
            evidence: {
              workId: obraFinal.workId,
              revision: obraFinal.revision,
              source: `agente_tools:${res.model}`,
              sourceRecordId: eventId,
              observedAt: occurredAt,
              receivedAt: occurredAt,
              reportedBy: "agente",
              verificationStatus: "verificado",
              validUntil: null,
            },
          }),
        }),
      );
    }

    return {
      ok: true,
      consultas: res.estadisticas.consultas,
      compromisos: res.estadisticas.compromisos,
      propuestas: res.estadisticas.propuestas + propuestasExtra,
      traza: res.traza,
      respuestaTexto: res.respuestaTexto,
    };
  }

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
          compromisoConfirmado: compromisoVigente(await compromisosDeLinea(db, obra.workId, lineId)) !== null,
        });
      } catch (e) {
        if (e instanceof ErrorConsulta) continue; // Línea sin uso en el plan o sin responsable en el directorio.
        throw e;
      }
      if (decision.accion === "bloqueada") {
        await registrarDecision(db, decision);
        return { ok: false, status: 409, error: "El agente está en pausa. No se envió nada y quedó registrado." };
      }
      if (decision.accion !== "omitir" && (await registrarDecision(db, decision, {
        actorId: "role" in actor ? actor.actorId : null,
        source: esPrincipalAnalisisDiario(actor) ? "analisis_diario" : "revision_manual",
      })) === "registrada") {
        consultas++;
        if (decision.accion === "enviar" && !respuestasGuionadas) {
          await entregarConsulta(db, {
            obra,
            clave: decision.consulta.clave,
            workItemId: decision.consulta.workItemId,
            toActorId: decision.mensaje.toActorId,
            texto: decision.mensaje.texto,
            occurredAt: decision.evento.occurredAt,
            enviar,
          });
        }
      }

      const clave =
        decision.accion === "enviar" ? decision.consulta.clave : decision.accion === "omitir" && decision.motivo === "duplicada" ? decision.clave : null;
      const evento = clave
        ? await db.auditEventRecord.findUnique({ where: { eventId: idEventoConsulta(clave) }, select: { occurredAt: true } })
        : null;
      if (evento && (await procesarRespuesta(db, modelo, obra, lineId, evento.occurredAt, respuestasGuionadas)) === "guardado") compromisos++;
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
