import { test } from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@reagenda/db";
import { construirConversacion } from "./conversacion.ts";
import { buildInbox } from "./inbox.ts";
import { decideProposal } from "./proposal-decision.ts";
import { revisarObra } from "./revisar.ts";
import { ana, carla, recordedModel, temporaryWorksite, WORK_ID } from "./test-support.ts";

const evento = (
  db: PrismaClient,
  datos: { eventId: string; category: string; actorId: string; role: string; action: string; summary: string; minuto: number; evidence: Record<string, unknown> },
) =>
  db.auditEventRecord.create({
    data: {
      eventId: datos.eventId,
      workId: WORK_ID,
      workItemId: "P-TAB",
      proposalId: null,
      revision: 1,
      category: datos.category,
      actorId: datos.actorId,
      role: datos.role,
      action: datos.action,
      summary: datos.summary,
      reason: null,
      occurredAt: `2026-03-02T08:${String(datos.minuto).padStart(2, "0")}:00.000Z`,
      evidenceJson: JSON.stringify(datos.evidence),
      resultingPlanVersion: 1,
    },
  });

const textos = async (db: PrismaClient, viewerActorId: string) =>
  (await construirConversacion({ db, workId: WORK_ID, viewerActorId }))!.entries.flatMap((e) => (e.kind === "message" ? [e.text] : []));

test("cada persona ve solo su conversación con el agente, no la de otro perfil", async (t) => {
  const db = await temporaryWorksite(t);
  await evento(db, { eventId: "EVT-MSG-ANA", category: "control", actorId: ana.actorId, role: ana.role, action: "mensaje_usuario", summary: "pregunta de Ana", minuto: 1, evidence: { source: "chat_web" } });
  await evento(db, { eventId: "EVT-AG-ANA", category: "control", actorId: "agente", role: "agent", action: "respuesta_agente", summary: "respuesta a Ana", minuto: 2, evidence: { source: "agente_tools:x", toActorId: ana.actorId } });
  await evento(db, { eventId: "EVT-MSG-CARLA", category: "control", actorId: carla.actorId, role: carla.role, action: "mensaje_usuario", summary: "pregunta de Carla", minuto: 3, evidence: { source: "chat_web" } });
  await evento(db, { eventId: "EVT-AG-LEGADO", category: "control", actorId: "agente", role: "agent", action: "respuesta_agente", summary: "respuesta a Carla", minuto: 4, evidence: { source: "agente_tools:x" } });
  await evento(db, { eventId: "EVT-CHAT-DIEGO", category: "chat", actorId: "ACT-SUB-PIN", role: "subcontractor", action: "mensaje_chat", summary: "aviso de Diego", minuto: 5, evidence: { actorId: "ACT-SUB-PIN" } });

  assert.deepEqual(await textos(db, ana.actorId), ["pregunta de Ana", "respuesta a Ana"]);
  assert.deepEqual(await textos(db, carla.actorId), ["pregunta de Carla", "respuesta a Carla"]);
  assert.deepEqual(await textos(db, "ACT-SUB-PIN"), ["aviso de Diego"]);
});

test("el subcontratista no ve la consulta al proveedor ni la propuesta: solo su tarjeta de conformidad", async (t) => {
  const db = await temporaryWorksite(t);
  assert.equal((await revisarObra({ db, modelo: recordedModel(), actor: carla, respuestasGuionadas: true })).ok, true);
  const { proposalId } = await db.alternativeProposalRecord.findFirstOrThrow();
  assert.equal((await decideProposal({ db, actor: carla, proposalId, input: { action: "aprobar", reason: "El frente está liberado." } })).ok, true);

  const vista = async (viewerActorId: string) => (await construirConversacion({ db, workId: WORK_ID, viewerActorId }))!.entries.map((e) => e.kind);
  assert.deepEqual(await vista("ACT-SUB-TB"), ["conformity_request"]);
  assert.deepEqual(await vista("ACT-SUB-PIN"), []);
  const deCarla = await vista(carla.actorId);
  assert.ok(deCarla.includes("proposal") && deCarla.includes("conformity_request") && deCarla.includes("message"));
});

test("la bandeja del subcontratista no muestra faltantes ni propuestas ajenas: solo la conformidad que le piden", async (t) => {
  const db = await temporaryWorksite(t);
  assert.equal((await revisarObra({ db, modelo: recordedModel(), actor: carla, respuestasGuionadas: true })).ok, true);
  const bandeja = async (viewerActorId: string) => (await buildInbox({ db, workId: WORK_ID, viewerActorId }))!.notifications;

  assert.ok((await bandeja(carla.actorId)).length > 0);
  assert.deepEqual(await bandeja("ACT-SUB-TB"), []);

  const { proposalId } = await db.alternativeProposalRecord.findFirstOrThrow();
  assert.equal((await decideProposal({ db, actor: carla, proposalId, input: { action: "aprobar", reason: "El frente está liberado." } })).ok, true);
  const deLuis = await bandeja("ACT-SUB-TB");
  assert.deepEqual(deLuis.map((n) => [n.kind, n.title, n.pending]), [["proposal", "Falta tu conformidad", true]]);
  assert.deepEqual(await bandeja("ACT-SUB-PIN"), []);
  assert.ok((await bandeja(carla.actorId)).some((n) => n.title === "Esperando a Luis"));
});
