import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@reagenda/db";
import type { AlternativeProposal, CanonicalRole, DecisionRecord } from "@reagenda/db/contracts";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { persistConfirmedConformity, persistDeclinedConformity, persistConformityProgress, persistProposalReview } from "@reagenda/db/s4";
import { respondToConformity } from "@reagenda/engine/conformity";
import { reviewProposal } from "@reagenda/engine/proposal-review";
import { solicitarConformidad } from "./conformidad.ts";
import { toDecision, toProposal } from "./records.ts";
import { nextSimulatedInstant } from "./simulated-clock.ts";
import { evaluateProposalBlocks } from "./supply.ts";
import { crearContextoAgente } from "../tools/contexto.ts";
import { crearHerramientasAgente } from "../tools/catalogo.ts";

export type ProposalDecisionInput =
  | { action: "aprobar"; reason: string }
  | { action: "corregir"; frontId: string; reason: string }
  | { action: "rechazar"; reason: string }
  // add-live-multiuser-chat 3.1: la conformidad del subcontratista entra por la misma ruta.
  | { action: "confirmar_cuadrilla"; reason?: string }
  | { action: "declinar_cuadrilla"; reason: string };

export type ProposalDecisionResult =
  | { ok: true; proposal: AlternativeProposal; replacement: AlternativeProposal | null; decision: DecisionRecord }
  | { ok: false; status: 403 | 404 | 409 | 422; error: string };

type Actor = { actorId: string; role: CanonicalRole; workId: string };

const STALE_PROPOSAL = "La propuesta perdió vigencia. Revisa el faltante actualizado.";
const CONFIRMACION_POR_DEFECTO = "Confirmo la cuadrilla en el frente propuesto.";

export const decideProposal = async ({
  db,
  actor,
  proposalId,
  input,
}: {
  db: PrismaClient;
  actor: Actor;
  proposalId: string;
  input: ProposalDecisionInput;
}): Promise<ProposalDecisionResult> => {
  if (input.action === "confirmar_cuadrilla" || input.action === "declinar_cuadrilla") {
    return decideConformity({ db, actor, proposalId, input });
  }
  const { workId, actorId } = actor;
  if (actor.role !== "site_manager") {
    return { ok: false, status: 403, error: "Solo terreno de esta obra puede revisar la propuesta." };
  }
  const snapshot = await getCurrentWorksite(workId, db);
  if (!snapshot) return { ok: false, status: 404, error: `La obra ${workId} aún no ha sido cargada.` };

  const row = await db.alternativeProposalRecord.findUnique({ where: { proposalId } });
  if (!row || row.workId !== workId) return { ok: false, status: 404, error: "La propuesta no existe." };
  const proposal = toProposal(row, []);

  const evaluation = await evaluateProposalBlocks(db, snapshot, proposal);
  if (!evaluation) return { ok: false, status: 409, error: STALE_PROPOSAL };

  const occurredAt = await nextSimulatedInstant(db, workId);
  if (!occurredAt) return { ok: false, status: 404, error: `La obra ${workId} aún no ha sido cargada.` };

  const result = reviewProposal(snapshot, evaluation, proposal, { actorId, workId }, {
    ...input,
    eventId: `EVT-DEC-${randomUUID().slice(0, 8)}`,
    occurredAt,
  });
  if (!result.ok) return { ok: false, status: result.status, error: result.reason };

  const { decision, replacement } = result;
  const saved = await persistProposalReview(db, {
    snapshot: result.snapshot,
    proposal: result.proposal,
    decision,
    replacement,
    correctedFrontId: input.action === "corregir" ? input.frontId : undefined,
  });
  if (saved === "conflicto") return { ok: false, status: 409, error: STALE_PROPOSAL };

  const decided = await db.alternativeProposalRecord.findUniqueOrThrow({ where: { proposalId } });
  // add-live-multiuser-chat 3.2: al aprobar, Luis recibe la solicitud sin depender del modelo.
  if (decision.action === "aprobar" && decided.status === "espera_conformidad") {
    await solicitarConformidad(db, result.snapshot, toProposal(decided, []));
  }
  return { ok: true, proposal: toProposal(decided, [decision]), replacement, decision };
};

/**
 * Confirmación o declinación del subcontratista dueño de la cuadrilla. El permiso por cargo, la
 * aprobación vigente de terreno, la pausa y la vigencia los decide `respondToConformity` (motor S4).
 */
async function decideConformity({
  db,
  actor,
  proposalId,
  input,
}: {
  db: PrismaClient;
  actor: Actor;
  proposalId: string;
  input: Extract<ProposalDecisionInput, { action: "confirmar_cuadrilla" | "declinar_cuadrilla" }>;
}): Promise<ProposalDecisionResult> {
  const { workId, actorId } = actor;
  if (actor.role !== "subcontractor") {
    return { ok: false, status: 403, error: "Solo el subcontratista de la cuadrilla puede responder." };
  }
  const snapshot = await getCurrentWorksite(workId, db);
  if (!snapshot) return { ok: false, status: 404, error: `La obra ${workId} aún no ha sido cargada.` };
  const row = await db.alternativeProposalRecord.findUnique({ where: { proposalId } });
  if (!row || row.workId !== workId) return { ok: false, status: 404, error: "La propuesta no existe." };
  const proposal = toProposal(row, []);

  const approvalRow = await db.decisionEventRecord.findFirst({
    where: { workId, proposalId, revision: proposal.revision, role: "site_manager", action: "aprobar" },
    orderBy: { createdAt: "desc" },
  });
  const priorConformities = (await db.decisionEventRecord.findMany({
    where: { workId, proposalId, revision: proposal.revision, role: "subcontractor", action: "confirmar_cuadrilla" },
    orderBy: { createdAt: "asc" },
  })).map(toDecision);
  const occurredAt = (await nextSimulatedInstant(db, workId)) ?? snapshot.simulatedNow;
  const evaluation = await evaluateProposalBlocks(db, snapshot, proposal);
  // Sin evaluación (propuesta aplicada o vencida) el motor igual decide permiso, pausa y repetición.
  const response = respondToConformity(
    snapshot,
    evaluation ?? ({ workItemId: "" } as never),
    proposal,
    approvalRow ? toDecision(approvalRow) : null,
    { actorId, workId },
    {
      action: input.action,
      eventId: `EVT-CONF-${randomUUID().slice(0, 8)}`,
      occurredAt,
      reason: input.reason?.trim() || (input.action === "confirmar_cuadrilla" ? CONFIRMACION_POR_DEFECTO : ""),
    },
    priorConformities,
  );
  if (!response.ok) return { ok: false, status: response.status, error: response.reason };
  if (response.outcome === "ya_aplicada") {
    return { ok: false, status: 409, error: "Ya confirmaste esta cuadrilla. El plan no cambia otra vez." };
  }

  if (response.outcome === "confirmada_parcial") {
    const saved = await persistConformityProgress(db, response);
    if (saved === "conflicto") return { ok: false, status: 409, error: STALE_PROPOSAL };
    const decided = await db.alternativeProposalRecord.findUniqueOrThrow({ where: { proposalId } });
    return { ok: true, proposal: toProposal(decided, [response.decision]), replacement: null, decision: response.decision };
  }

  const saved =
    response.outcome === "aplicada"
      ? await persistConfirmedConformity(db, response)
      : await persistDeclinedConformity(db, response);
  if (saved === "conflicto") return { ok: false, status: 409, error: STALE_PROPOSAL };

  const decided = await db.alternativeProposalRecord.findUniqueOrThrow({ where: { proposalId } });
  let replacement: AlternativeProposal | null = null;
  if (response.outcome === "declinada" && approvalRow) {
    const ctx = crearContextoAgente({ db, workId, actor, mode: "review", modelId: "seguimiento_determinista" });
    const tool = crearHerramientasAgente(ctx).tools.redistribuir_carga;
    const next = await tool.execute!({ workItemId: proposal.workItemId, action: "buscar" }, {
      toolCallId: response.decision.eventId, messages: [], context: {},
    });
    if ("proposalId" in next && next.proposalId) {
      const row = await db.alternativeProposalRecord.findFirst({ where: { workId, proposalId: next.proposalId, status: "propuesta" } });
      if (row) replacement = toProposal(row, []);
    } else if ("status" in next && (next.status === "agotado" || next.status === "busqueda_incompleta")) {
      const { eventId, revision, occurredAt, evidence, resultingPlanVersion, workItemId } = response.decision;
      await db.auditEventRecord.create({ data: {
        eventId: `${eventId}-SEGUIMIENTO`, workId, workItemId, proposalId, revision, occurredAt, resultingPlanVersion,
        category: "control", action: "solicitar_aclaracion_interna", actorId: "agente", role: "agent",
        summary: "No encontré otra opción verificable con los datos actuales. ¿Puedes confirmar otro turno o la disponibilidad de otra cuadrilla?",
        evidenceJson: JSON.stringify({ ...evidence, actorId: approvalRow.actorId }),
      } });
    }
  }
  return { ok: true, proposal: toProposal(decided, [response.decision]), replacement, decision: response.decision };
}
