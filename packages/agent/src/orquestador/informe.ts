// present-site-manager-briefing 3.1 (design.md, decisión 3): informe de Leadway para la vista de la obra.
// Se arma solo con registros persistidos, así que se reconstruye igual tras reiniciar la aplicación.
// Reutiliza `construirConversacion` para propuestas, conformidades y la espera del proveedor:
// el informe sigue las mismas reglas que el chat.
import type { PrismaClient } from "@reagenda/db";
import type { CanonicalRole } from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { construirConversacion } from "./conversacion.ts";
import { GRUPOS_HERRAMIENTAS, grupoDelPaso, ordenarGrupos, type GrupoHerramienta } from "./pasos-revision.ts";
import { NOMBRES_HERRAMIENTAS, type NombreHerramienta } from "../tools/contexto.ts";
import {
  ACCION_REVISION_FALLIDA,
  ACCION_REVISION_TERMINADA,
  type EvidenciaRevision,
  type OrigenRevision,
} from "./revision-preventiva.ts";

export type EstadoPartidaInforme = "shortage" | "at_risk" | "unverified" | "covered";
export type PartidaInforme = { workItemId: string; status: EstadoPartidaInforme; shortage: string };

export type EstadoInforme = "listo" | "falta_revisar" | "pausado";
export type EstadoAgente = "espera_decision" | "esperando_otros" | "al_dia" | "pausado" | "incompleta";

export type BloqueInforme = { date: string; startTime: string; endTime: string };
export type DecisionInforme = {
  proposalId: string;
  workItemName: string;
  fromFront: string | null;
  toFront: string;
  /** Frente propuesto: «Corregir» lo descarta (misma acción que la tarjeta del chat). */
  toFrontId: string;
  blocks: BloqueInforme[];
  canAct: boolean;
};
export type EsperaInforme = { kind: "proveedor" | "conformidad" | "terreno"; text: string };
export type HechoInforme = {
  /** Evento de `AuditEventRecord` que respalda el hecho. */
  id: string;
  kind: "aviso" | "consulta" | "respuesta" | "propuesta" | "plan";
  text: string;
  detail: string | null;
  /** Solo para consultas: si la entrega externa falló, no se da por enviada. */
  delivery: "enviado" | "fallido" | null;
  occurredAt: string;
};

export type InformeObra = {
  workId: string;
  status: EstadoInforme;
  agentState: EstadoAgente;
  revision: number;
  planVersion: number;
  reviewedAt: string | null;
  origin: OrigenRevision | null;
  say: string;
  detail: string;
  decision: DecisionInforme | null;
  waiting: EsperaInforme[];
  done: HechoInforme[];
  toolsUsed: GrupoHerramienta[];
  shortageCount: number;
  atRiskCount: number;
  workItemsVersion: string;
};

const MAX_HECHOS = 8;
const ACTORES_AGENTE = new Set(["agente", "AGENTE"]);

/** Último elemento que cumple la condición (el target del proyecto no incluye `findLast`). */
function ultimo<T, S extends T = T>(lista: readonly T[], cumple: ((x: T) => x is S) | ((x: T) => boolean)): S | undefined {
  for (let i = lista.length - 1; i >= 0; i--) if (cumple(lista[i])) return lista[i] as S;
  return undefined;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

function textoPartidas(faltante: number, riesgo: number): string {
  if (faltante === 0 && riesgo === 0) return "Ninguna partida tiene faltante.";
  const partes = [
    faltante > 0 ? plural(faltante, "partida con faltante", "partidas con faltante") : null,
    riesgo > 0 ? plural(riesgo, "en riesgo", "en riesgo") : null,
  ].filter(Boolean);
  return `${partes.join(" y ")}.`.replace(/^./, (c) => c.toUpperCase());
}

/** Huella corta y estable del estado de las partidas, para la marca de cambios (design.md, decisión 8). */
export function huellaPartidas(partidas: PartidaInforme[]): string {
  const texto = [...partidas]
    .sort((a, b) => a.workItemId.localeCompare(b.workItemId))
    .map((p) => `${p.workItemId}:${p.status}:${p.shortage}`)
    .join("|");
  let hash = 5381;
  for (let i = 0; i < texto.length; i++) hash = ((hash << 5) + hash + texto.charCodeAt(i)) >>> 0;
  return hash.toString(16);
}

const sinCodigos = (texto: string) =>
  texto
    .replace(/\s*(para|de) la OC-[\w-]+/g, "")
    .replace(/^Propuesta:\s*/, "")
    .replace(/\.$/, "");

const leerEvidencia = (json: string): Partial<EvidenciaRevision> => {
  try {
    return JSON.parse(json) as Partial<EvidenciaRevision>;
  } catch {
    return {};
  }
};

export async function construirInforme({
  db,
  workId,
  viewer,
  partidas,
}: {
  db: PrismaClient;
  workId: string;
  viewer: { actorId: string; role: CanonicalRole };
  partidas: PartidaInforme[];
}): Promise<InformeObra | null> {
  const obra = await getCurrentWorksite(workId, db);
  const conversacion = await construirConversacion({ db, workId, viewerActorId: viewer.actorId });
  if (!obra || !conversacion) return null;

  const eventos = await db.auditEventRecord.findMany({
    where: { workId },
    orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }],
  });
  // Solo cuenta lo ocurrido desde la última carga o reinicio de la obra.
  const marca = ultimo(eventos, (e) => e.action === "reiniciar_obra" || e.category === "carga");
  const ciclo = marca ? eventos.slice(eventos.indexOf(marca)) : eventos;
  const nombrePartida = (id: string) => obra.workItems.find((w) => w.workItemId === id)?.name ?? "la partida";

  // Revisión: última terminada o fallida del ciclo.
  const cierres = ciclo.filter((e) => e.action === ACCION_REVISION_TERMINADA || e.action === ACCION_REVISION_FALLIDA);
  const ultimoCierre = cierres.at(-1) ?? null;
  const ultimaTerminada = ultimo(cierres, (e) => e.action === ACCION_REVISION_TERMINADA) ?? null;
  const evidenciaTerminada = ultimaTerminada ? leerEvidencia(ultimaTerminada.evidenceJson) : {};
  const revisadaActual = cierres.some((e) => e.action === ACCION_REVISION_TERMINADA && e.revision === obra.revision);
  const fallida = ultimoCierre?.action === ACCION_REVISION_FALLIDA && ultimoCierre.revision === obra.revision;
  const pausado = obra.control.agentPaused;
  const status: EstadoInforme = pausado ? "pausado" : revisadaActual ? "listo" : "falta_revisar";

  // Decisión vigente: la propuesta más reciente que sigue en estado «propuesta».
  const propuesta = ultimo(conversacion.entries,
    (e): e is Extract<typeof e, { kind: "proposal" }> => e.kind === "proposal" && e.proposal.status === "propuesta",
  );
  let decision: DecisionInforme | null = null;
  if (propuesta) {
    const p = propuesta.proposal;
    const destino = p.alternatives.find((a) => a.frontId === p.recommendedFrontId) ?? null;
    if (destino) {
      const bloques = p.affectedAssignments
        .map((id) => obra.plan.find((b) => b.assignmentId === id))
        .filter((b) => b !== undefined);
      const origen = obra.fronts.find((f) => f.frontId === bloques[0]?.frontId)?.name ?? null;
      decision = {
        proposalId: p.proposalId,
        workItemName: nombrePartida(p.workItemId),
        fromFront: origen,
        toFront: destino.frontName,
        toFrontId: destino.frontId,
        blocks: bloques.map((b) => ({ date: b.date, startTime: b.startTime, endTime: b.endTime })),
        canAct: viewer.role === "site_manager" && !pausado,
      };
    }
  }

  // Espera de otros.
  const waiting: EsperaInforme[] = [];
  if (conversacion.awaitingSupplierReply) {
    const consulta = ultimo(ciclo, (e) => e.action === "consultar_proveedor");
    waiting.push({
      kind: "proveedor",
      text: `Esperando respuesta del proveedor de ${consulta ? nombrePartida(consulta.workItemId).toLowerCase() : "materiales"}`,
    });
  }
  const conformidad = ultimo(conversacion.entries,
    (e): e is Extract<typeof e, { kind: "conformity_request" }> => e.kind === "conformity_request" && e.status === "pendiente",
  );
  if (conformidad) {
    const dueno = obra.actors.find((a) => a.actorId === conformidad.ownerActorId);
    const crew = obra.crews.find((c) => c.ownerActorId === conformidad.ownerActorId);
    waiting.push({
      kind: "conformidad",
      text: `Esperando a ${dueno?.personaName ?? "el subcontratista"}${crew ? ` · ${crew.organization}` : ""}`,
    });
  }
  if (decision && !decision.canAct && viewer.role !== "site_manager") {
    waiting.push({ kind: "terreno", text: "Esperando la decisión del jefe de terreno" });
  }

  // Lo que hizo por su cuenta, del más reciente al más antiguo.
  const envios = ciclo.filter((e) => e.action === "envio_whatsapp");
  const hechos: HechoInforme[] = [];
  for (const e of ciclo) {
    const partida = nombrePartida(e.workItemId);
    if (ACTORES_AGENTE.has(e.actorId) && e.action.startsWith("avisar_")) {
      const texto =
        e.action === "avisar_sin_oc"
          ? "Avisé a abastecimiento"
          : e.action === "avisar_sin_aviso_recepcion"
            ? "Pedí el aviso de recepción"
            : e.action === "avisar_despacho_sin_confirmar"
              ? "Avisé del despacho sin confirmar"
              : "Avisé a los responsables";
      hechos.push({ id: e.eventId, kind: "aviso", text: texto, detail: partida.toLowerCase(), delivery: null, occurredAt: e.occurredAt });
    } else if (e.action === "consultar_proveedor") {
      const envio = envios.find((x) => x.workItemId === e.workItemId && x.occurredAt >= e.occurredAt);
      const delivery = envio ? (leerEvidencia(envio.evidenceJson) as { outcome?: string }).outcome === "enviado" ? "enviado" : "fallido" : null;
      hechos.push({
        id: e.eventId,
        kind: "consulta",
        text: `Consulté al proveedor de ${partida.toLowerCase()}`,
        detail: delivery === "enviado" ? "por WhatsApp" : delivery === "fallido" ? "no le llegó por WhatsApp" : null,
        delivery,
        occurredAt: e.occurredAt,
      });
    } else if (e.action === "tool:interpretar_respuesta_proveedor") {
      hechos.push({ id: e.eventId, kind: "respuesta", text: "Registré la respuesta del proveedor", detail: sinCodigos(e.summary), delivery: null, occurredAt: e.occurredAt });
    } else if (e.action === "proponer_alternativa") {
      hechos.push({ id: e.eventId, kind: "propuesta", text: "Propuse otro frente", detail: sinCodigos(e.summary), delivery: null, occurredAt: e.occurredAt });
    } else if (e.category === "plan") {
      hechos.push({ id: e.eventId, kind: "plan", text: "Actualicé el plan", detail: `versión ${e.resultingPlanVersion}`, delivery: null, occurredAt: e.occurredAt });
    }
  }
  // Lo mismo repetido en otra revisión (por ejemplo, el mismo aviso) se muestra una vez: la más reciente.
  const vistos = new Set<string>();
  const done = hechos
    .reverse()
    .filter((h) => {
      const clave = `${h.kind}|${h.text}|${h.detail ?? ""}`;
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    })
    .slice(0, MAX_HECHOS);

  const shortageCount = partidas.filter((p) => p.status === "shortage").length;
  const atRiskCount = partidas.filter((p) => p.status === "at_risk").length;
  const resumen = textoPartidas(shortageCount, atRiskCount);
  const agentState: EstadoAgente = pausado
    ? "pausado"
    : fallida
      ? "incompleta"
      : decision?.canAct
        ? "espera_decision"
        : waiting.length > 0
          ? "esperando_otros"
          : "al_dia";

  const faltante = ultimo(ciclo, (e) => e.action === "calcular_faltante" && /^Faltan/.test(e.summary));
  const [say, detail] = ((): [string, string] => {
    if (pausado) return ["Estoy en pausa.", "No reviso, no aviso ni consulto hasta que administración me reanude."];
    if (fallida) return ["No pude terminar la revisión.", "No cambié nada del plan. Puedes reintentar sin duplicar avisos."];
    if (decision?.canAct) {
      return [
        faltante ? sinCodigos(faltante.summary) + "." : `Tengo una propuesta para ${decision.workItemName.toLowerCase()}.`,
        `¿Muevo la cuadrilla al ${decision.toFront.toLowerCase()}?`,
      ];
    }
    if (decision) return [`Hay una propuesta para ${decision.workItemName.toLowerCase()}.`, "Espera la decisión del jefe de terreno."];
    if (conformidad) return ["Aprobado. Ahora falta el subcontratista.", `Le pedí que confirme el ${conformidad.frontName.toLowerCase()}.`];
    if (conversacion.awaitingSupplierReply) return ["Todo avisado. Espero a los proveedores.", `${resumen} Te traigo una propuesta apenas respondan.`];
    // El plan cambió después de la última revisión (por ejemplo, terreno aprobó y el subcontratista confirmó):
    // se dice tal cual. Sigue faltando revisar la versión nueva; se revisa al volver a entrar o con «Revisar de nuevo».
    if (status === "falta_revisar" && ultimaTerminada && obra.planVersion > ultimaTerminada.resultingPlanVersion) {
      return [`Plan actualizado a la versión ${obra.planVersion}.`, `Lo confirmaron terreno y el subcontratista. ${resumen}`];
    }
    if (status === "falta_revisar") return ["Todavía no reviso lo último de la obra.", resumen];
    if (obra.planVersion > 1) return [`Plan al día en la versión ${obra.planVersion}.`, resumen];
    return ["Todo al día.", resumen];
  })();

  // Herramientas usadas desde la última carga o reinicio, igual que «lo que hice por mi cuenta»: las
  // revisiones registran sus fases y las trazas `tool:*` cubren lo hecho fuera de una revisión
  // (por ejemplo, al llegar la respuesta del proveedor por WhatsApp).
  const deRevisiones = ciclo
    .filter((e) => e.action === ACCION_REVISION_TERMINADA)
    .flatMap((e) => leerEvidencia(e.evidenceJson).groups ?? [])
    .filter((g): g is GrupoHerramienta => (GRUPOS_HERRAMIENTAS as readonly string[]).includes(g));
  const deHerramientas = ciclo
    .filter((e) => e.action.startsWith("tool:"))
    .map((e) => e.action.slice("tool:".length))
    .filter((nombre): nombre is NombreHerramienta => (NOMBRES_HERRAMIENTAS as readonly string[]).includes(nombre))
    .map((nombre) => grupoDelPaso(nombre));
  // Al procesar la respuesta del proveedor fuera del bucle, el cálculo y la propuesta quedan con su propia acción.
  const deCuadrillas = ciclo.some((e) => e.action === "calcular_faltante" || e.action === "proponer_alternativa")
    ? (["cuadrillas"] as GrupoHerramienta[])
    : [];
  const grupos = ordenarGrupos([...deRevisiones, ...deHerramientas, ...deCuadrillas]);

  return {
    workId,
    status,
    agentState,
    revision: obra.revision,
    planVersion: obra.planVersion,
    reviewedAt: ultimaTerminada?.occurredAt ?? null,
    origin: evidenciaTerminada.origin ?? null,
    say,
    detail,
    decision,
    waiting,
    done,
    toolsUsed: grupos,
    shortageCount,
    atRiskCount,
    workItemsVersion: huellaPartidas(partidas),
  };
}
