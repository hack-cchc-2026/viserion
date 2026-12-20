// Decide cuándo se vuelve a consultar el chat interno (add-live-multiuser-chat 4.1).
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Conversation } from "../lib/contracts/conversation.schemas.ts";
import { shouldPollConversation } from "./conversation-polling.ts";

const base = {
  contractVersion: "1.1",
  workId: "OBRA-CASO-CERO",
  workName: "Obra",
  viewerActorId: "ACT-TERRENO",
  agentPaused: false,
  planVersion: 1,
  actors: [],
  fronts: [],
  crews: [],
  entries: [],
} as unknown as Conversation;

const conEntrada = (entry: unknown) => ({ ...base, entries: [entry] }) as unknown as Conversation;

test("no consulta sin datos ni cuando no espera a nadie", () => {
  assert.equal(shouldPollConversation(undefined), false);
  assert.equal(shouldPollConversation(base), false);
  assert.equal(shouldPollConversation({ ...base, awaitingSupplierReply: false }), false);
  assert.equal(shouldPollConversation(conEntrada({ kind: "proposal", proposal: { status: "propuesta" } })), false);
  assert.equal(shouldPollConversation(conEntrada({ kind: "conformity_request", status: "confirmada" })), false);
});

test("consulta mientras espera a Rosa, a la conformidad o a una solicitud pendiente", () => {
  assert.equal(shouldPollConversation({ ...base, awaitingSupplierReply: true }), true);
  assert.equal(shouldPollConversation(conEntrada({ kind: "proposal", proposal: { status: "espera_conformidad" } })), true);
  assert.equal(shouldPollConversation(conEntrada({ kind: "conformity_request", status: "pendiente" })), true);
});
