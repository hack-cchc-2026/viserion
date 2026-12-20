import { test } from "node:test";
import assert from "node:assert/strict";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { reviewPtabDispatch } from "@reagenda/db/s1";
import { construirConversacion } from "./conversacion.ts";
import { siguienteInstante } from "../tools/foco.ts";
import { carla, temporaryWorksite, WORK_ID } from "./test-support.ts";

test("un aviso creado después de conversar queda debajo de esos mensajes, no arriba", async (t) => {
  const db = await temporaryWorksite(t);
  const obra = (await getCurrentWorksite(WORK_ID, db))!;
  const base = { workId: WORK_ID, workItemId: "P-TAB", proposalId: null, revision: obra.revision, category: "control", reason: null, resultingPlanVersion: obra.planVersion };
  await db.auditEventRecord.create({
    data: { ...base, eventId: "EVT-MSG-PREVIO", actorId: carla.actorId, role: carla.role, action: "mensaje_usuario", summary: "pregunta previa", occurredAt: await siguienteInstante(db, obra), evidenceJson: JSON.stringify({ source: "chat_web" }) },
  });
  await db.auditEventRecord.create({
    data: { ...base, eventId: "EVT-AG-PREVIO", actorId: "agente", role: "agent", action: "respuesta_agente", summary: "respuesta previa", occurredAt: await siguienteInstante(db, obra), evidenceJson: JSON.stringify({ source: "agente_tools:x", toActorId: carla.actorId }) },
  });
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal((await reviewPtabDispatch(WORK_ID, db)).ok, true);

  const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: carla.actorId }))!;
  const mensajes = chat.entries.flatMap((e) => (e.kind === "message" ? [e] : []));
  assert.deepEqual(mensajes.map((m) => m.text.slice(0, 16)), ["pregunta previa", "respuesta previa", "P-TAB: 120 planc"]);
  const instantes = mensajes.map((m) => Date.parse(m.occurredAt));
  assert.ok(instantes[2] > instantes[1]);

  const siguiente = await siguienteInstante(db, obra);
  assert.ok(Date.parse(siguiente) >= instantes[2], "un mensaje posterior no queda antes del aviso");
});
