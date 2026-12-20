// Contrato de la tarjeta de conformidad (add-live-multiuser-chat 3.3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { conformityRequestEntrySchema, conversationEntrySchema, reviewRequestSchema, reviewSyncResponseSchema } from "./conversation.schemas.ts";

const valida = {
  entryId: "ENT-AV-CONF-OBRA-CASO-CERO-PROP-P-TAB-R2",
  occurredAt: "2026-12-20T08:18:00-03:00",
  kind: "conformity_request",
  text: "Luis, terreno aprobó mover tu cuadrilla al piso 6. Confirma si puedes tomarlo.",
  proposalId: "PROP-P-TAB-R2",
  workItemId: "P-TAB",
  frontId: "F-P6",
  frontName: "piso 6",
  ownerActorId: "ACT-SUB-TB",
  blocks: [{ assignmentId: "TB3", aliasId: "A3", date: "2026-12-28", startTime: "08:00", endTime: "13:00" }],
  status: "pendiente",
  canAct: true,
};

test("acepta una solicitud de conformidad válida como entrada de la conversación", () => {
  assert.equal(conversationEntrySchema.parse(valida).kind, "conformity_request");
});

test("rechaza estado desconocido, bloques vacíos, hora mal formada y canAct ausente", () => {
  assert.equal(conformityRequestEntrySchema.safeParse({ ...valida, status: "aprobada" }).success, false);
  assert.equal(conformityRequestEntrySchema.safeParse({ ...valida, blocks: [] }).success, false);
  assert.equal(conformityRequestEntrySchema.safeParse({ ...valida, blocks: [{ ...valida.blocks[0], startTime: "8:00" }] }).success, false);
  assert.equal(conformityRequestEntrySchema.safeParse({ ...valida, canAct: undefined }).success, false);
});

test("la revisión conserva el modo completo y valida la sincronización contra revisión y plan", () => {
  assert.equal(reviewRequestSchema.parse({ mode: "full" }).mode, "full");
  assert.equal(reviewRequestSchema.parse({ mode: "synchronize", workId: "OBRA-A" }).mode, "synchronize");
  assert.equal(reviewRequestSchema.safeParse({ mode: "synchronize", workId: "" }).success, false);
  const sync = {
    workId: "OBRA-A", revision: 4, planVersion: 2, agentPaused: false,
    evaluatedRevision: 4, evaluatedPlanVersion: 2, isCurrent: true, evaluations: [],
  };
  assert.equal(reviewSyncResponseSchema.parse(sync).isCurrent, true);
  assert.equal(reviewSyncResponseSchema.safeParse({ ...sync, planVersion: 0 }).success, false);
});
