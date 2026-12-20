// Conformidad de Luis por la ruta de decisiones (add-live-multiuser-chat 3.1 y 3.2) en SQLite temporal.
// Escenarios de conversation-actions: «Confirmación de Luis crea el plan v2», «Luis declina», «Otro cargo
// intenta confirmar», «Confirmación sin aprobación previa», «Acción repetida» y «Agente en pausa».
import { test } from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { controlAgent } from "./agent-control.ts";
import { CASE_ZERO_WORK_ITEM_ID } from "./case-zero.ts";
import { construirConversacion } from "./conversacion.ts";
import { decideProposal } from "./proposal-decision.ts";
import { solicitarConformidad } from "./conformidad.ts";
import { revisarObra } from "./revisar.ts";
import { ana, carla, recordedModel, temporaryWorksite, WORK_ID } from "./test-support.ts";

const luis = { actorId: "ACT-SUB-TB", role: "subcontractor" as const, workId: WORK_ID };
const diego = { actorId: "ACT-SUB-PIN", role: "subcontractor" as const, workId: WORK_ID };

async function propuestaRevisada(t: Parameters<typeof temporaryWorksite>[0]) {
  const db = await temporaryWorksite(t);
  assert.equal((await revisarObra({ db, modelo: recordedModel(), actor: carla, respuestasGuionadas: true })).ok, true);
  const fila = await db.alternativeProposalRecord.findFirstOrThrow();
  return { db, proposalId: fila.proposalId };
}

const aprobar = (db: PrismaClient, proposalId: string) =>
  decideProposal({ db, actor: carla, proposalId, input: { action: "aprobar", reason: "El frente está liberado." } });
const confirmar = (db: PrismaClient, proposalId: string, actor = luis) =>
  decideProposal({ db, actor, proposalId, input: { action: "confirmar_cuadrilla" } });

const estado = async (db: PrismaClient) => ({
  plan: (await getCurrentWorksite(WORK_ID, db))!.planVersion,
  decisiones: await db.decisionEventRecord.count(),
  reservas: JSON.stringify(await db.inventoryRecord.findMany({ orderBy: { materialId: "asc" }, select: { reservedJson: true } })),
});

test("aprobar emite una sola solicitud de conformidad para Luis, dueño de la cuadrilla, y ninguna para Diego", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  assert.equal((await aprobar(db, proposalId)).ok, true);
  const avisos = await db.internalNotice.findMany({ where: { kind: "solicitud_conformidad" } });
  assert.deepEqual(avisos.map((a) => a.recipientId), ["ACT-SUB-TB"]);
  const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: carla.actorId }))!;
  const request = chat.entries.find((entry) => entry.kind === "conformity_request");
  assert.equal(request?.kind, "conformity_request");
  if (request?.kind === "conformity_request") {
    assert.equal(request.status, "pendiente");
    assert.equal(request.ownerActorId, "ACT-SUB-TB");
  }
});

test("una opción con dos empresas dirige una solicitud independiente a cada dueña de cuadrilla", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  await db.workActor.create({ data: {
    workId: WORK_ID, actorId: "ACT-SUB-EL", role: "subcontractor", roleLabel: "Subcontratista eléctrico",
    personaName: "Elena", organization: "Eléctricos Obra Ltda.",
  } });
  const snapshot = (await getCurrentWorksite(WORK_ID, db))!;
  snapshot.crews.find((crew) => crew.crewId === "EL")!.ownerActorId = "ACT-SUB-EL";
  snapshot.actors.push({ actorId: "ACT-SUB-EL", role: "subcontractor", roleLabel: "Subcontratista eléctrico", personaName: "Elena", organization: "Eléctricos Obra Ltda." });
  const proposal = {
    proposalId: `${proposalId}-DOS`,
    workItemId: "P-TAB",
    affectedAssignments: ["TB3", "TB4"],
    recommendedFrontId: null,
    moves: [
      { assignmentId: "TB3", frontId: "F-P6", crewId: "TB", activityId: "ACT-PTAB-P6-EST", requirementId: "REQ-PTAB-PERFILES", materialId: "MAT-PERFIL-MET", unit: "perfil", plannedQuantity: 100 },
      { assignmentId: "TB4", frontId: "F-P6", crewId: "EL", activityId: "ACT-PTAB-P6-EST", requirementId: "REQ-PTAB-PERFILES", materialId: "MAT-PERFIL-MET", unit: "perfil", plannedQuantity: 100 },
    ],
  };
  const request = await solicitarConformidad(db, snapshot, proposal as never);
  assert.ok(request.ok, !request.ok ? request.reason : "");
  assert.ok(request.ok, JSON.stringify(request.ok ? request.recipients : request));
  const notices = await db.internalNotice.findMany({ where: { workId: WORK_ID, kind: "solicitud_conformidad" } });
  assert.deepEqual(notices.map((notice) => notice.recipientId).sort(), ["ACT-SUB-EL", luis.actorId].sort());
  assert.equal(new Set(notices.map((notice) => notice.noticeId)).size, 2);
});

test("confirmación de Luis crea el plan v2 con TB3 y TB4 en el frente aprobado y reserva los perfiles", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  const frente = (await db.alternativeProposalRecord.findUniqueOrThrow({ where: { proposalId } })).recommendedFrontId;
  assert.equal((await aprobar(db, proposalId)).ok, true);
  const antes = await estado(db);
  const r = await confirmar(db, proposalId);
  assert.ok(r.ok, !r.ok ? r.error : "");
  assert.equal(r.decision.action, "confirmar_cuadrilla");
  assert.equal(r.proposal.status, "aplicada");
  const obra = (await getCurrentWorksite(WORK_ID, db))!;
  assert.equal(obra.planVersion, 2);
  const movidos = obra.plan.filter((b) => r.proposal.affectedAssignments.includes(b.assignmentId));
  assert.ok(movidos.length > 0 && movidos.every((b) => b.frontId === frente));
  assert.notEqual((await estado(db)).reservas, antes.reservas, "se reservan los perfiles");
});

test("Luis declina un frente: queda registrado y Carla recibe otra opción sin alterar el plan", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  await aprobar(db, proposalId);
  const r = await decideProposal({ db, actor: luis, proposalId, input: { action: "declinar_cuadrilla", reason: "No podemos trabajar en el frente propuesto." } });
  assert.ok(r.ok, !r.ok ? r.error : "");
  assert.equal(r.proposal.status, "rechazada");
  assert.ok(r.replacement);
  assert.notEqual(r.replacement.proposalId, proposalId);
  assert.equal(r.replacement.recommendedFrontId, "F-P6");
  assert.equal(await db.internalNotice.count({ where: { kind: "solicitud_conformidad" } }), 1);
  assert.equal((await getCurrentWorksite(WORK_ID, db))!.planVersion, 1);
  const decision = await db.decisionEventRecord.findFirstOrThrow({ where: { action: "declinar_cuadrilla" } });
  assert.equal(decision.reason, "No podemos trabajar en el frente propuesto.");
  const caseRecord = await db.alternativeCaseRecord.findUniqueOrThrow({ where: { caseId: `CASO-${WORK_ID}-${decision.workItemId}` } });
  assert.match(caseRecord.blockersJson, /cuadrilla_declino/);
  const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: carla.actorId }))!;
  const request = chat.entries.find((entry) => entry.kind === "conformity_request");
  assert.equal(request?.kind, "conformity_request");
  if (request?.kind === "conformity_request") {
    assert.equal(request.status, "declinada");
    assert.equal(request.ownerActorId, luis.actorId);
  }
  assert.ok(chat.entries.some((entry) => entry.kind === "message" && entry.text.includes("Luis no puede tomar la propuesta")));
  assert.ok(chat.entries.some((entry) => entry.kind === "proposal" && entry.proposal.proposalId === r.replacement?.proposalId));
  const repeat = await decideProposal({ db, actor: luis, proposalId, input: { action: "declinar_cuadrilla", reason: "No podemos tomarlo." } });
  assert.equal(repeat.ok, false);
  assert.equal(await db.alternativeProposalRecord.count(), 2);
});

test("otro cargo intenta confirmar: Carla, Ana o Diego reciben 403 y el plan no cambia", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  await aprobar(db, proposalId);
  const antes = await estado(db);
  for (const actor of [carla, ana, diego]) {
    const r = await confirmar(db, proposalId, actor as typeof luis);
    assert.equal(!r.ok && r.status, 403, actor.actorId);
  }
  assert.deepEqual(await estado(db), antes);
});

test("confirmación sin aprobación previa: se rechaza sin cambios", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  const antes = await estado(db);
  const r = await confirmar(db, proposalId);
  assert.equal(!r.ok && r.status, 409);
  assert.deepEqual(await estado(db), antes);
});

test("acción repetida: la segunda confirmación no crea otra versión ni duplica registros", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  await aprobar(db, proposalId);
  assert.equal((await confirmar(db, proposalId)).ok, true);
  const despues = await estado(db);
  const otra = await confirmar(db, proposalId);
  assert.equal(!otra.ok && otra.status, 409);
  assert.deepEqual(await estado(db), despues);
  assert.equal(despues.plan, 2);
  const segundaAprobacion = await aprobar(db, proposalId);
  assert.equal(segundaAprobacion.ok, false);
  assert.equal(await db.internalNotice.count({ where: { kind: "solicitud_conformidad" } }), 1);
});

test("agente en pausa: Luis recibe 409 y no se registra nada", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  await aprobar(db, proposalId);
  assert.equal((await controlAgent({ db, actor: ana, workItemId: CASE_ZERO_WORK_ITEM_ID, action: "pausar_agente", reason: null })).ok, true);
  const antes = await estado(db);
  const r = await confirmar(db, proposalId);
  assert.equal(!r.ok && r.status, 409);
  assert.match(!r.ok ? r.error : "", /pausa/);
  assert.deepEqual(await estado(db), antes);
});

// Tarjeta de conformidad en el chat interno (tarea 3.3).
test("tarjeta de conformidad: Luis puede actuar mientras está pendiente; Carla la ve sin acciones y Diego no la ve; tras confirmar nadie actúa", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  await aprobar(db, proposalId);
  const tarjeta = async (viewerActorId: string) => {
    const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId }))!;
    const entradas = chat.entries.filter((e) => e.kind === "conformity_request");
    assert.equal(entradas.length, 1, viewerActorId);
    const [e] = entradas;
    assert.ok(e.kind === "conformity_request");
    return e;
  };
  const deLuis = await tarjeta(luis.actorId);
  assert.deepEqual([deLuis.status, deLuis.canAct, deLuis.ownerActorId, deLuis.proposalId], ["pendiente", true, "ACT-SUB-TB", proposalId]);
  assert.ok(deLuis.blocks.length > 0 && deLuis.blocks.every((b) => /^\d{2}:\d{2}$/.test(b.startTime)));
  assert.equal((await tarjeta(carla.actorId)).canAct, false);
  const chatDiego = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: diego.actorId }))!;
  assert.ok(!chatDiego.entries.some((e) => e.kind === "conformity_request"));
  const chatLuis = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: luis.actorId }))!;
  assert.ok(!chatLuis.entries.some((e) => e.kind === "message" && e.entryId.startsWith("ENT-AV-CONF")), "la solicitud no se repite como aviso");

  assert.equal((await confirmar(db, proposalId)).ok, true);
  const despues = await tarjeta(luis.actorId);
  assert.deepEqual([despues.status, despues.canAct], ["confirmada", false]);
  assert.equal((await tarjeta(carla.actorId)).status, "confirmada");
  const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: carla.actorId }))!;
  assert.ok(chat.entries.some((e) => e.kind === "plan_updated" && e.planVersion === 2));
});

test("tarjeta tras declinar: queda declinada y el chat dice que Luis no puede", async (t) => {
  const { db, proposalId } = await propuestaRevisada(t);
  await aprobar(db, proposalId);
  await decideProposal({ db, actor: luis, proposalId, input: { action: "declinar_cuadrilla", reason: "Estamos en otra obra." } });
  const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: carla.actorId }))!;
  const card = chat.entries.find((e) => e.kind === "conformity_request");
  assert.ok(card?.kind === "conformity_request" && card.status === "declinada" && !card.canAct);
  assert.ok(chat.entries.some((e) => e.kind === "message" && e.text.startsWith("Luis no puede tomar la propuesta.")));
});
