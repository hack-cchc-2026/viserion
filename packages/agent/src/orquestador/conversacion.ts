// Chat de la obra (GET /api/conversation) reconstruido desde SQLite: avisos de S1 dirigidos a
// quien mira (InternalNotice), consultas del agente (AuditEventRecord), respuestas del proveedor (DeliveryCommitmentRecord), la cuenta de S1
// y las propuestas de S4 (AlternativeProposalRecord). No hay tabla de mensajes: el chat se
// reconstruye igual tras un reinicio (escenario «Reconstrucción» de decision-center).
// La forma coincide con conversationSchema de app-web (lib/contracts), que valida la respuesta.
// [R] La cuenta se recalcula sobre la línea base (plan v1) de S0, porque las evaluaciones no se
// guardan. Vale mientras las revisiones ocurran antes de cambiar el plan, como en el caso cero.
// Las decisiones humanas (DecisionEventRecord de S4) se muestran como mensaje de quien decide, con su
// motivo, seguido de la respuesta del agente, igual que el escenario de prueba de la pantalla. La
// confirmación de la cuadrilla agrega «plan actualizado». Los mensajes libres quedan fuera.
import type { PrismaClient } from "@reagenda/db";
import type {
  ActorDirectoryEntry,
  AlternativeProposal,
  Crew,
  DecisionRecord,
  DeliveryCommitment,
  ReadinessEvaluation,
  WorkFront,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { findAffectedCrew } from "@reagenda/engine";
import type { Compromiso } from "../compromiso.ts";
import { compromisosDeLinea } from "../persistencia.ts";
import { evaluarLinea } from "./evaluacion.ts";
import { sumarMinutos } from "./reloj.ts";
import { limpiarTextoPlano } from "../tools/ejecutor.ts";

export const AUTOR_AGENTE = "agent";

type Base = { entryId: string; occurredAt: string };
export type EntradaConversacion =
  | (Base & { kind: "message"; authorId: string; text: string })
  | (Base & { kind: "shortage"; text: string; evaluation: ReadinessEvaluation; commitment: DeliveryCommitment })
  | (Base & { kind: "proposal"; text: string | null; proposal: AlternativeProposal })
  | (Base & { kind: "plan_updated"; planVersion: number; decisions: DecisionRecord[] })
  | (Base & {
      kind: "conformity_request";
      text: string;
      proposalId: string;
      workItemId: string;
      frontId: string | null;
      frontName: string;
      ownerActorId: string;
      blocks: Array<{ assignmentId: string; aliasId: string | null; date: string; startTime: string; endTime: string }>;
      status: "pendiente" | "confirmada" | "declinada" | "vencida";
      canAct: boolean;
    });

export type Conversacion = {
  contractVersion: "1.1";
  workId: string;
  workName: string;
  viewerActorId: string;
  agentPaused: boolean;
  awaitingSupplierReply: boolean;
  planVersion: number;
  actors: ActorDirectoryEntry[];
  fronts: WorkFront[];
  crews: Crew[];
  entries: EntradaConversacion[];
};

// `envio_whatsapp`: entrega de la consulta por WhatsApp o su falla (add-live-multiuser-chat 1.2).
const ACCIONES_VISIBLES = ["consultar_proveedor", "solicitar_aclaracion_interna", "consulta_bloqueada", "envio_whatsapp"];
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

function leerEvidencia(json: string): Record<string, unknown> {
  try {
    const valor: unknown = JSON.parse(json);
    return valor && typeof valor === "object" ? (valor as Record<string, unknown>) : {};
  } catch {
    return {};
  }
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
  const reloj = await db.auditEventRecord.findMany({ where: { workId }, select: { occurredAt: true, createdAt: true } });
  const instanteDeAviso = (aviso: { noticeId: string; createdAt: Date }) => {
    const propio = instantes.get(`EVT-${aviso.noticeId}`) ?? obra.simulatedNow;
    const ultimoPrevio = reloj
      .filter((e) => e.createdAt.getTime() < aviso.createdAt.getTime())
      .reduce<string | null>((max, e) => (max === null || Date.parse(e.occurredAt) > Date.parse(max) ? e.occurredAt : max), null);
    return ultimoPrevio !== null && Date.parse(ultimoPrevio) > Date.parse(propio) ? sumarMinutos(ultimoPrevio, 1) : propio;
  };
  for (const a of avisos) {
    // La solicitud de conformidad se muestra como tarjeta para todos (más abajo), no como aviso.
    if (a.kind === "solicitud_conformidad") continue;
    entradas.push({
      entryId: `ENT-${a.noticeId}`,
      kind: "message",
      occurredAt: instanteDeAviso(a),
      authorId: AUTOR_AGENTE,
      text: a.body,
    });
  }

  const eventos = await db.auditEventRecord.findMany({
    where: {
      workId,
      OR: [
        { category: "consulta", action: { in: ACCIONES_VISIBLES } },
        { category: "control", action: { in: ["mensaje_usuario", "respuesta_agente", "mensaje_chat", "solicitar_aclaracion_interna"] } },
        { category: "chat" },
      ],
    },
    orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }],
  });
  const destinatario = new Map<string, string>();
  const recepcionesAsignadas = await db.providerMessageRecord.findMany({
    where: { workId, contactEventId: { not: null } },
    select: { messageId: true, contactEventId: true },
  });
  const solicitudesContacto = await db.auditEventRecord.findMany({
    where: { eventId: { in: recepcionesAsignadas.flatMap((recepcion) => recepcion.contactEventId ? [recepcion.contactEventId] : []) }, workId },
    select: { eventId: true, evidenceJson: true },
  });
  const solicitantePorConsulta = new Map<string, string>();
  for (const solicitud of solicitudesContacto) {
    const requesterActorId = leerEvidencia(solicitud.evidenceJson).contactDetail &&
      (leerEvidencia(solicitud.evidenceJson).contactDetail as { requesterActorId?: unknown }).requesterActorId;
    if (typeof requesterActorId === "string") solicitantePorConsulta.set(solicitud.eventId, requesterActorId);
  }
  const destinatarioPorMensajeProveedor = new Map<string, string>();
  for (const recepcion of recepcionesAsignadas) {
    const requesterActorId = recepcion.contactEventId ? solicitantePorConsulta.get(recepcion.contactEventId) : undefined;
    if (requesterActorId) destinatarioPorMensajeProveedor.set(recepcion.messageId, requesterActorId);
  }
  let ultimoInterno: string | undefined;
  for (const e of eventos) {
    const evidencia = leerEvidencia(e.evidenceJson);
    if (e.action === "mensaje_usuario" && e.role === "supplier") {
      const messageId = e.eventId.startsWith("EVT-WA-IN-") ? e.eventId.slice("EVT-WA-IN-".length) : "";
      const requesterActorId = destinatarioPorMensajeProveedor.get(messageId) ??
        (typeof evidencia.unresolvedRecipientId === "string" ? evidencia.unresolvedRecipientId : undefined);
      if (requesterActorId) destinatario.set(e.eventId, requesterActorId);
    } else if (e.action === "mensaje_usuario" && e.role !== "supplier") {
      ultimoInterno = e.actorId;
      destinatario.set(e.eventId, e.actorId);
    } else if (e.category === "chat" || (e.category === "control" && (e.action === "mensaje_chat" || e.action === "solicitar_aclaracion_interna"))) {
      const autor = typeof evidencia.actorId === "string" ? evidencia.actorId : e.actorId;
      destinatario.set(e.eventId, autor);
    } else if (e.action === "respuesta_agente" && e.eventId.startsWith("EVT-AG-")) {
      const pregunta = typeof evidencia.toActorId === "string" ? evidencia.toActorId : ultimoInterno;
      if (pregunta) destinatario.set(e.eventId, pregunta);
    }
  }
  const visible = (eventId: string) => {
    const fila = eventos.find((evento) => evento.eventId === eventId);
    if (fila?.role === "supplier" && fila.action === "mensaje_usuario") return destinatario.get(eventId) === viewerActorId;
    return (destinatario.get(eventId) ?? viewerActorId) === viewerActorId;
  };
  const decisionesPropias = new Set(
    (await db.decisionEventRecord.findMany({ where: { workId, actorId: viewerActorId }, select: { eventId: true } })).map((d) => d.eventId),
  );
  const esSubcontratista = obra.actors.find((a) => a.actorId === viewerActorId)?.role === "subcontractor";
  const leCorresponde = (entrada: EntradaConversacion) => {
    if (!esSubcontratista) return true;
    if (entrada.kind === "conformity_request") return entrada.ownerActorId === viewerActorId;
    const origen = entrada.entryId.slice("ENT-".length).replace(/-(AGENTE|PLAN)$/, "");
    if (decisionesPropias.has(origen)) return true;
    if (destinatario.get(origen) === viewerActorId) return true;
    return avisos.some((a) => a.noticeId === origen);
  };

  for (const e of eventos) {
    if (!visible(e.eventId)) continue;
    if (e.action === "respuesta_agente") {
      // Omitimos registros legados de resumen redundante al final de «Revisar ahora».
      if (e.eventId.startsWith("EVT-REV-TOOLS-")) continue;
      const textoLimpio = limpiarTextoPlano(e.summary);
      if (!textoLimpio) continue;
      entradas.push({
        entryId: `ENT-${e.eventId}`,
        kind: "message",
        occurredAt: e.occurredAt,
        authorId: AUTOR_AGENTE,
        text: textoLimpio,
      });
      continue;
    }
    entradas.push({
      entryId: `ENT-${e.eventId}`,
      kind: "message",
      occurredAt: e.occurredAt,
      authorId: e.action === "mensaje_usuario" || e.action === "mensaje_chat" ? e.actorId : AUTOR_AGENTE,
      text: e.summary,
    });
    const motivo = leerEvidencia(e.evidenceJson).unresolvedReason;
    if (e.role === "supplier" && e.action === "mensaje_usuario" && typeof motivo === "string") {
      entradas.push({ entryId: `ENT-${e.eventId}-ACLARAR`, kind: "message", occurredAt: e.occurredAt, authorId: AUTOR_AGENTE, text: motivo });
    }
  }

  const idsEventos = new Set(eventos.map((e) => e.eventId));
  const lineas = obra.purchaseOrderLines.map((l) => l.lineId).filter((id): id is string => id !== null);
  for (const lineId of lineas) {
    const compromisos = await compromisosDeLinea(db, workId, lineId);
    for (const c of compromisos) {
      // Si llegó por WhatsApp, el mensaje de Rosa ya está como `mensaje_usuario` (add-live-multiuser-chat 2.3): no se repite.
      if (!idsEventos.has(`EVT-WA-IN-${c.evidence.sourceRecordId}`)) {
        entradas.push({ entryId: `ENT-${c.eventId}`, kind: "message", occurredAt: c.evidence.receivedAt, authorId: c.supplierId, text: c.original });
      }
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
  const porId = new Map(propuestas.map((p) => [p.proposalId, p]));
  const nombreFrente = (frontId: string | null) => base.fronts.find((f) => f.frontId === frontId)?.name.toLowerCase() ?? "frente propuesto";

  // Decisiones humanas. Se agregan antes que las propuestas para que, a la misma hora, el motivo de
  // terreno preceda a la propuesta de reemplazo que provoca.
  const decisiones: DecisionRecord[] = (
    await db.decisionEventRecord.findMany({ where: { workId }, orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }] })
  ).map((d) => ({
    contractVersion: "1.1",
    eventId: d.eventId,
    workId: d.workId,
    workItemId: d.workItemId,
    proposalId: d.proposalId,
    revision: d.revision,
    actorId: d.actorId,
    role: d.role as DecisionRecord["role"],
    action: d.action as DecisionRecord["action"],
    reason: d.reason,
    occurredAt: d.occurredAt,
    evidence: JSON.parse(d.evidenceJson),
    resultingPlanVersion: d.resultingPlanVersion,
  }));
  const correcciones = new Map<string, DecisionRecord>();
  for (const d of decisiones) {
    // Si la decisión salió de un mensaje del chat (corrección por herramienta), ese mensaje ya muestra el
    // motivo: no se repite. Se reconoce porque lo último que escribió alguien antes de la decisión fue
    // un mensaje de la misma persona, sin respuesta del agente entre medio.
    const previo = eventos.filter((e) => Date.parse(e.occurredAt) <= Date.parse(d.occurredAt)).at(-1);
    const vinoDelChat = previo?.action === "mensaje_usuario" && previo.actorId === d.actorId && visible(previo.eventId);
    if (!vinoDelChat) {
      entradas.push({ entryId: `ENT-${d.eventId}`, kind: "message", occurredAt: d.occurredAt, authorId: d.actorId, text: d.reason });
    }
    const fila = d.proposalId ? porId.get(d.proposalId) : undefined;
    if (d.action === "corregir") {
      correcciones.set(d.eventId, d);
      // Sin frente viable no hay propuesta de reemplazo: el agente lo dice y el plan no cambia.
      if (!propuestas.some((p) => p.proposalId.endsWith(`:${d.eventId}`))) {
        entradas.push({
          entryId: `ENT-${d.eventId}-AGENTE`,
          kind: "message",
          occurredAt: d.occurredAt,
          authorId: AUTOR_AGENTE,
          text: `Entendido, descarto el ${nombreFrente(fila?.recommendedFrontId ?? null)}. No encontré otro frente viable; el plan no cambia.`,
        });
      }
    } else if (d.action === "aprobar") {
      const propuesta = fila ? { workItemId: fila.workItemId, affectedAssignments: JSON.parse(fila.affectedAssignmentsJson) as string[] } : null;
      const cuadrilla = propuesta ? findAffectedCrew(base, propuesta as AlternativeProposal) : undefined;
      const sub = obra.actors.find((a) => a.actorId === cuadrilla?.ownerActorId && a.role === "subcontractor")?.personaName ?? "el subcontratista";
      entradas.push({
        entryId: `ENT-${d.eventId}-AGENTE`,
        kind: "message",
        occurredAt: d.occurredAt,
        authorId: AUTOR_AGENTE,
        text: `Listo. Le pedí conformidad a ${sub}, subcontratista de la cuadrilla. El plan no cambia hasta que confirme.`,
      });
    } else if (d.action === "rechazar") {
      const persona = obra.actors.find((a) => a.actorId === d.actorId)?.personaName ?? "Terreno";
      entradas.push({
        entryId: `ENT-${d.eventId}-AGENTE`,
        kind: "message",
        occurredAt: d.occurredAt,
        authorId: AUTOR_AGENTE,
        text: `${persona} rechazó la propuesta. Quedó registrado con su motivo y el plan no cambia.`,
      });
    } else if (d.action === "declinar_cuadrilla") {
      const sub = obra.actors.find((a) => a.actorId === d.actorId)?.personaName ?? "El subcontratista";
      entradas.push({
        entryId: `ENT-${d.eventId}-AGENTE`,
        kind: "message",
        occurredAt: d.occurredAt,
        authorId: AUTOR_AGENTE,
        text: `${sub} no puede tomar la propuesta. Quedó registrado con su motivo y el plan sigue en la versión ${d.resultingPlanVersion}.`,
      });
    } else if (d.action === "confirmar_cuadrilla") {
      const aprobacion = decisiones.find((x) => x.action === "aprobar" && x.proposalId === d.proposalId);
      entradas.push({
        entryId: `ENT-${d.eventId}-PLAN`,
        kind: "plan_updated",
        occurredAt: d.occurredAt,
        planVersion: d.resultingPlanVersion,
        decisions: aprobacion ? [aprobacion, d] : [d],
      });
    }
  }

  for (const p of propuestas) {
    const proposal: AlternativeProposal = {
      contractVersion: "1.1",
      proposalId: p.proposalId,
      workId: p.workId,
      revision: p.revision,
      workItemId: p.workItemId,
      optionId: p.optionId,
      moves: p.movesJson ? JSON.parse(p.movesJson) : undefined,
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
      text: textoPropuesta(p.proposalId),
      proposal,
    });
  }

  // Solicitudes de conformidad (add-live-multiuser-chat 3.3): una tarjeta por propuesta aprobada, visible
  // para todo el chat interno; solo el dueño de la cuadrilla puede actuar mientras esté pendiente.
  const solicitudes = await db.internalNotice.findMany({ where: { workId, kind: "solicitud_conformidad" }, orderBy: { createdAt: "asc" } });
  for (const s of solicitudes) {
    const proposalId = [...porId.keys()].find((id) =>
      s.noticeId === `AV-CONF-${workId}-${id}` || s.noticeId === `AV-CONF-${workId}-${id}-${s.recipientId}`
    );
    if (!proposalId) continue;
    const fila = porId.get(proposalId);
    if (!fila) continue;
    const aprobacion = decisiones.find((d) => d.action === "aprobar" && d.proposalId === proposalId);
    const respuesta = decisiones.find((d) => (d.action === "confirmar_cuadrilla" || d.action === "declinar_cuadrilla") && d.proposalId === proposalId && d.actorId === s.recipientId);
    const status =
      respuesta?.action === "confirmar_cuadrilla"
          ? ("confirmada" as const)
          : respuesta?.action === "declinar_cuadrilla"
            ? ("declinada" as const)
            : fila.status === "espera_conformidad"
              ? ("pendiente" as const)
              : ("vencida" as const);
    const afectados = JSON.parse(fila.affectedAssignmentsJson) as string[];
    const blocks = afectados
      .map((id) => base.plan.find((b) => b.assignmentId === id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b))
      .map((b) => ({ assignmentId: b.assignmentId, aliasId: b.aliasId ?? null, date: b.date, startTime: b.startTime, endTime: b.endTime }));
    if (!blocks.length) continue;
    entradas.push({
      entryId: `ENT-${s.noticeId}`,
      kind: "conformity_request",
      occurredAt: aprobacion?.occurredAt ?? obra.simulatedNow,
      text: s.body,
      proposalId,
      workItemId: fila.workItemId,
      frontId: fila.recommendedFrontId,
      frontName: nombreFrente(fila.recommendedFrontId),
      ownerActorId: s.recipientId,
      blocks,
      status,
      canAct: status === "pendiente" && viewerActorId === s.recipientId,
    });
  }

  function textoPropuesta(proposalId: string): string {
    // Un reemplazo lleva el identificador de la corrección que lo originó: «{original}:{eventId}».
    const correccion = correcciones.get(proposalId.slice(proposalId.lastIndexOf(":") + 1));
    if (!correccion) return "Para que la cuadrilla no pierda la jornada, te propongo esto:";
    const original = correccion.proposalId ? porId.get(correccion.proposalId) : undefined;
    return `Entendido, descarto el ${nombreFrente(original?.recommendedFrontId ?? null)}. Revisé de nuevo los frentes y te propongo otro:`;
  }

  // Orden cronológico estable: a igual instante se conserva el orden del flujo.
  const ordenadas = entradas.map((e, i) => ({ e, i })).sort((x, y) => Date.parse(x.e.occurredAt) - Date.parse(y.e.occurredAt) || x.i - y.i);
  return {
    contractVersion: "1.1",
    workId: obra.workId,
    workName: obra.workName,
    viewerActorId,
    agentPaused: obra.control.agentPaused,
    // Tras una respuesta aceptada la revisión avanza, así que solo cuenta la consulta de la revisión vigente.
    awaitingSupplierReply: eventos.some((e) => e.action === "consultar_proveedor" && e.revision === obra.revision),
    planVersion: obra.planVersion,
    actors: obra.actors,
    fronts: obra.fronts,
    crews: obra.crews,
    entries: ordenadas.map(({ e }) => e).filter(leCorresponde),
  };
}
