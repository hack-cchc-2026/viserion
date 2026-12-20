import { z } from "zod";

// present-site-manager-briefing 3.2 (design.md, decisión 3): contrato del informe de Leadway en /obras/[workId].
// Sin modelo persistente propio: se arma en `construirInforme` (packages/agent) con `AuditEventRecord`
// (incluida la acción `revision_terminada`), `InternalNotice` y la conversación, todos en schema.prisma.
// `revisando` sale del bloqueo en memoria del servidor, no de la base.

export const BRIEFING_TOOL_GROUPS = ["compras", "bodega", "proveedores", "cuadrillas", "avisos"] as const;
export const toolGroupSchema = z.enum(BRIEFING_TOOL_GROUPS);

export const briefingStatusSchema = z.enum(["listo", "falta_revisar", "revisando", "pausado"]);
export const agentStateSchema = z.enum(["espera_decision", "esperando_otros", "al_dia", "pausado", "incompleta"]);

export const briefingDecisionSchema = z.object({
  proposalId: z.string().min(1),
  workItemName: z.string(),
  fromFront: z.string().nullable(),
  toFront: z.string(),
  toFrontId: z.string().min(1),
  blocks: z.array(z.object({ date: z.string(), startTime: z.string(), endTime: z.string() })),
  canAct: z.boolean(),
});

export const briefingSchema = z.object({
  workId: z.string().min(1),
  status: briefingStatusSchema,
  agentState: agentStateSchema,
  revision: z.number().int(),
  planVersion: z.number().int(),
  reviewedAt: z.string().nullable(),
  origin: z.enum(["daily", "entry", "manual"]).nullable(),
  say: z.string(),
  detail: z.string(),
  decision: briefingDecisionSchema.nullable(),
  waiting: z.array(z.object({ kind: z.enum(["proveedor", "conformidad", "terreno"]), text: z.string() })),
  done: z.array(
    z.object({
      id: z.string().min(1),
      kind: z.enum(["aviso", "consulta", "respuesta", "propuesta", "plan"]),
      text: z.string(),
      detail: z.string().nullable(),
      delivery: z.enum(["enviado", "fallido"]).nullable(),
      occurredAt: z.string(),
    }),
  ),
  toolsUsed: z.array(toolGroupSchema),
  shortageCount: z.number().int(),
  atRiskCount: z.number().int(),
  workItemsVersion: z.string(),
  /** Solo terreno y administración pueden pedir una revisión. */
  canReview: z.boolean(),
});

/** Parte `data-paso` del flujo de `POST /api/briefing/review`: un paso real, en primera persona. */
export const reviewStepSchema = z.object({ step: z.string(), text: z.string(), group: toolGroupSchema.nullable() });
/** Parte `data-fin`: cierre de la revisión. */
export const reviewEndSchema = z.object({ ok: z.boolean(), error: z.string().optional() });

export type Briefing = z.infer<typeof briefingSchema>;
export type BriefingDecision = z.infer<typeof briefingDecisionSchema>;
export type ToolGroup = z.infer<typeof toolGroupSchema>;
export type AgentState = z.infer<typeof agentStateSchema>;
export type ReviewStep = z.infer<typeof reviewStepSchema>;
export type ReviewEnd = z.infer<typeof reviewEndSchema>;
