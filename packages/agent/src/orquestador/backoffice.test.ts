import { test } from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@reagenda/db";
import { getCurrentWorksite } from "@reagenda/db/s0";
import { controlAgent } from "./agent-control.ts";
import { buildAuditLog } from "./audit-log.ts";
import { CASE_ZERO_WORK_ITEM_ID } from "./case-zero.ts";
import { construirConversacion } from "./conversacion.ts";
import { buildInbox } from "./inbox.ts";
import { decideProposal } from "./proposal-decision.ts";
import { revisarObra } from "./revisar.ts";
import { ana, carla, recordedModel, rosa, temporaryWorksite, WORK_ID } from "./test-support.ts";

const review = (db: PrismaClient) => revisarObra({ db, modelo: recordedModel(), actor: carla, respuestasGuionadas: true });

const auditLog = async (db: PrismaClient) => {
  const result = await buildAuditLog({ db, workId: WORK_ID, workItemId: CASE_ZERO_WORK_ITEM_ID });
  assert.ok(result.ok);
  return result.log;
};

const inbox = async (db: PrismaClient) => (await buildInbox({ db, workId: WORK_ID, viewerActorId: carla.actorId }))!;

const currentProposal = async (db: PrismaClient) => {
  const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: carla.actorId }))!;
  const entry = chat.entries.filter((item) => item.kind === "proposal").at(-1);
  assert.ok(entry?.kind === "proposal");
  return entry.proposal;
};

const pause = (db: PrismaClient) =>
  controlAgent({ db, actor: ana, workItemId: CASE_ZERO_WORK_ITEM_ID, action: "pausar_agente", reason: null });

const stateOf = async (db: PrismaClient) => ({
  work: await getCurrentWorksite(WORK_ID, db),
  proposals: await db.alternativeProposalRecord.findMany({ orderBy: { proposalId: "asc" } }),
  decisions: await db.decisionEventRecord.count(),
  events: await db.auditEventRecord.count(),
});

test("historial: la obra recién cargada muestra la carga atribuida a Ana y, tras revisar, cada hecho en orden", async (t) => {
  const db = await temporaryWorksite(t);
  const loaded = await auditLog(db);
  assert.equal(loaded.workItemId, "P-TAB");
  assert.equal(loaded.currentPlanVersion, 1);
  assert.equal(loaded.agentPaused, false);
  assert.deepEqual(loaded.events.map((event) => [event.category, event.action, event.actorId]), [["carga", "cargar_obra", "ACT-ADMIN"]]);
  assert.equal(loaded.actors.find((actor) => actor.actorId === "ACT-ADMIN")?.personaName, "Ana");

  assert.equal((await review(db)).ok, true);
  const reviewed = await auditLog(db);
  assert.deepEqual(reviewed.events.map((event) => event.action), [
    "cargar_obra",
    "avisar_despacho_sin_confirmar",
    "consultar_proveedor",
    "calcular_faltante",
    "proponer_alternativa",
  ]);
  const instants = reviewed.events.map((event) => Date.parse(event.occurredAt));
  assert.deepEqual(instants, [...instants].sort((left, right) => left - right));
});

test("historial: una obra sin cargar o una partida sin registro responden 404", async (t) => {
  const db = await temporaryWorksite(t);
  const unknownWork = await buildAuditLog({ db, workId: "OBRA-NO-EXISTE", workItemId: CASE_ZERO_WORK_ITEM_ID });
  assert.equal(!unknownWork.ok && unknownWork.status, 404);
  const emptyItem = await buildAuditLog({ db, workId: WORK_ID, workItemId: "P-SIN-REGISTRO" });
  assert.equal(!emptyItem.ok && emptyItem.status, 404);
});

test("historial: el aviso de despacho de S1 entra con categoría aviso y evidencia completa", async (t) => {
  const db = await temporaryWorksite(t);
  const { reviewPtabDispatch } = await import("@reagenda/db/s1");
  assert.equal((await reviewPtabDispatch(WORK_ID, db)).outcome, "aviso_registrado");
  const notice = (await auditLog(db)).events.find((event) => event.category === "aviso");
  assert.ok(notice);
  assert.equal(notice.evidence.workId, WORK_ID);
  assert.ok(notice.evidence.observedAt && notice.evidence.receivedAt && notice.evidence.reportedBy);
  assert.equal(notice.evidence.verificationStatus, "verificado");
});

test("pausa confirmada: Ana pausa, el estado queda guardado y el historial le atribuye la acción", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const before = await auditLog(db);
  const paused = await pause(db);
  assert.ok(paused.ok);
  assert.equal(paused.agentPaused, true);
  assert.equal(paused.event.actorId, "ACT-ADMIN");
  assert.match(paused.event.summary, /^Ana pausó el agente\./);
  assert.ok(Date.parse(paused.event.occurredAt) > Date.parse(before.events.at(-1)!.occurredAt));

  const after = await auditLog(db);
  assert.equal(after.agentPaused, true);
  assert.deepEqual(after.events.at(-1), paused.event);
  assert.equal(after.currentPlanVersion, 1);
});

test("acción rechazada: pausar dos veces o sin ser administración conserva el último estado confirmado", async (t) => {
  const db = await temporaryWorksite(t);
  assert.equal((await pause(db)).ok, true);
  const events = await db.auditEventRecord.count();

  const repeated = await pause(db);
  assert.deepEqual(repeated, { ok: false, status: 409, error: "El agente ya estaba en pausa." });
  for (const actor of [carla, rosa]) {
    const denied = await controlAgent({ db, actor, workItemId: CASE_ZERO_WORK_ITEM_ID, action: "reanudar_agente", reason: null });
    assert.equal(!denied.ok && denied.status, 403);
  }
  assert.equal((await getCurrentWorksite(WORK_ID, db))!.control.agentPaused, true);
  assert.equal(await db.auditEventRecord.count(), events);

  const resumed = await controlAgent({ db, actor: ana, workItemId: CASE_ZERO_WORK_ITEM_ID, action: "reanudar_agente", reason: null });
  assert.ok(resumed.ok);
  assert.equal(resumed.agentPaused, false);
  assert.match(resumed.event.summary, /^Ana reanudó el agente\.$/);
});

test("bandeja: antes de revisar muestra las alertas de S1 sin pendientes de decisión", async (t) => {
  const db = await temporaryWorksite(t);
  const { notifications, agentPaused } = await inbox(db);
  assert.equal(agentPaused, false);
  const summary = notifications.map((item) => [item.workItemId, item.kind, item.status, item.title]);
  assert.deepEqual(summary, [
    ["P-CER", "order_missing", "at_risk", "P-CER no tiene orden de compra"],
    ["P-CER", "shortage", "short", "Faltan 60 m2 para P-CER"],
    ["P-PIN", "warehouse_notice_missing", "at_risk", "P-PIN sin aviso a bodega"],
    ["P-PIN", "shortage", "short", "Faltan 80 litros para P-PIN"],
    ["P-TAB", "shortage", "at_risk", "P-TAB sin despacho confirmado"],
    ["P-TAB", "shortage", "short", "Faltan 120 planchas para P-TAB"],
  ]);
  assert.equal(notifications[0].note, "Responsable: Paula (Jefe de abastecimiento).");
  assert.deepEqual(notifications.map((item) => item.action), [null, null, null, null, null, null]);
  assert.equal(notifications.some((item) => item.pending), false);
  assert.equal(notifications.some((item) => item.kind === "daily_report_missing"), false);
});

test("bandeja: tras revisar muestra la propuesta por aprobar y el faltante con su cuenta", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const { notifications } = await inbox(db);
  const [proposal, ...alerts] = notifications;
  assert.deepEqual(alerts.map((item) => item.pending), [true, false, false, false, false]);
  assert.equal(proposal.kind, "proposal");
  assert.equal(proposal.status, "open");
  assert.equal(proposal.pending, true);
  assert.equal(proposal.title, "Propuesta por aprobar: mover B1 y B2 al piso 4");
  assert.match(proposal.summary, /hasta que apruebes y Luis confirme\.$/);

  const shortage = alerts.find((item) => item.workItemId === "P-TAB");
  assert.ok(shortage);
  assert.equal(shortage.status, "short");
  assert.equal(shortage.pending, true);
  assert.equal(shortage.title, "Faltan 50 planchas para P-TAB");
  assert.equal(shortage.summary, "B1 y B2, lunes 28 desde las 08:00. Stock físico: sin dato.");
  assert.equal(shortage.action, "open_chat");
  assert.deepEqual(shortage.evidence, [
    { label: "Respuesta de Rosa", value: "70 el miércoles 23 y 50 el martes 29" },
    { label: "Bloque B1", value: "5 de 30 planchas" },
    { label: "Bloque B2", value: "0 de 25 planchas" },
  ]);
});

test("corrección: Carla descarta el piso 4, la propuesta se invalida y nace otra para el piso 6 sin cambiar el plan", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const first = await currentProposal(db);
  assert.equal(first.recommendedFrontId, "F-P4");
  const reason = "El piso 4 está con los eléctricos.";

  const result = await decideProposal({ db, actor: carla, proposalId: first.proposalId, input: { action: "corregir", frontId: "F-P4", reason } });
  assert.ok(result.ok);
  assert.equal(result.proposal.status, "invalidada");
  assert.equal(result.proposal.reasons.at(-1), `Corregida por terreno: ${reason}`);
  assert.equal(result.replacement?.status, "propuesta");
  assert.equal(result.replacement?.recommendedFrontId, "F-P6");
  assert.equal(result.decision.actorId, "ACT-TERRENO");
  assert.equal(result.decision.resultingPlanVersion, 1);

  const work = (await getCurrentWorksite(WORK_ID, db))!;
  assert.equal(work.planVersion, 1);
  assert.equal(work.revision, first.revision + 1);
  const blocked = work.fronts.find((front) => front.frontId === "F-P4");
  assert.equal(blocked?.released, false);
  assert.equal(blocked?.releaseNote, reason);

  const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: carla.actorId }))!;
  const tail = chat.entries.slice(-2);
  assert.deepEqual(tail.map((entry) => entry.kind), ["message", "proposal"]);
  assert.ok(tail[0].kind === "message" && tail[0].authorId === "ACT-TERRENO" && tail[0].text === reason);
  assert.ok(tail[1].kind === "proposal" && tail[1].proposal.proposalId === result.replacement?.proposalId);
  assert.match(tail[1].kind === "proposal" ? (tail[1].text ?? "") : "", /^Entendido, descarto el piso 4/);

  const log = await auditLog(db);
  assert.deepEqual(log.events.slice(-2).map((event) => [event.category, event.action, event.actorId]), [
    ["decision", "corregir", "ACT-TERRENO"],
    ["propuesta", "proponer_alternativa", "agente"],
  ]);
  assert.equal(log.events.at(-2)!.summary, "Terreno indicó que el piso 4 no se puede usar. La propuesta anterior queda sin efecto.");

  const { notifications } = await inbox(db);
  assert.equal(notifications[0].title, "Propuesta por aprobar: mover B1 y B2 al piso 6");
  assert.equal(notifications[0].note, "Reemplaza a la propuesta anterior, que terreno corrigió.");
});

test("aprobación vigente: queda en espera de conformidad de Luis y el plan conserva su versión y sus reservas", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const proposal = await currentProposal(db);
  const before = (await getCurrentWorksite(WORK_ID, db))!;

  const result = await decideProposal({ db, actor: carla, proposalId: proposal.proposalId, input: { action: "aprobar", reason: "Apruebo la propuesta." } });
  assert.ok(result.ok);
  assert.equal(result.proposal.status, "espera_conformidad");
  assert.equal(result.replacement, null);

  const after = (await getCurrentWorksite(WORK_ID, db))!;
  assert.equal(after.planVersion, 1);
  assert.equal(after.revision, before.revision);
  assert.deepEqual(after.plan, before.plan);
  assert.deepEqual(after.inventory, before.inventory);

  const { notifications } = await inbox(db);
  assert.equal(notifications[0].status, "awaiting");
  assert.equal(notifications[0].title, "Esperando a Luis");
  assert.equal(notifications[0].summary, "Aprobaste mover B1 y B2 al piso 4. El plan no cambia hasta que Luis confirme.");
  assert.equal(notifications.some((item) => item.pending), false);
  assert.equal(
    (await auditLog(db)).events.at(-1)!.summary,
    "Terreno aprobó mover B1 y B2 al piso 4. El plan sigue en la versión 1 hasta que confirme el subcontratista.",
  );
});

test("rechazo: se cierra con motivo sin cambiar el plan ni reservar", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const proposal = await currentProposal(db);
  const before = (await getCurrentWorksite(WORK_ID, db))!;
  const reason = "Prefiero esperar las planchas.";

  const result = await decideProposal({ db, actor: carla, proposalId: proposal.proposalId, input: { action: "rechazar", reason } });
  assert.ok(result.ok);
  assert.equal(result.proposal.status, "rechazada");
  assert.equal(result.proposal.reasons.at(-1), `Rechazada por terreno: ${reason}`);
  const after = (await getCurrentWorksite(WORK_ID, db))!;
  assert.deepEqual([after.planVersion, after.revision], [1, before.revision]);
  assert.deepEqual(after.inventory, before.inventory);

  assert.equal((await auditLog(db)).events.at(-1)!.summary, "Terreno rechazó la propuesta. El plan sigue en la versión 1.");
  const { notifications } = await inbox(db);
  assert.equal(notifications[0].status, "rejected");
  assert.deepEqual(notifications[0].evidence.at(-1), { label: "Motivo", value: reason });
});

test("propuesta vencida o inexistente: el servidor informa su estado y no aplica la decisión", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const first = await currentProposal(db);
  const corrected = await decideProposal({ db, actor: carla, proposalId: first.proposalId, input: { action: "corregir", frontId: "F-P4", reason: "Piso 4 bloqueado." } });
  assert.ok(corrected.ok);
  const before = await stateOf(db);

  const stale = await decideProposal({ db, actor: carla, proposalId: first.proposalId, input: { action: "aprobar", reason: "Apruebo la propuesta." } });
  assert.deepEqual(stale, { ok: false, status: 409, error: "La propuesta perdió vigencia. Revisa el faltante actualizado." });
  const missing = await decideProposal({ db, actor: carla, proposalId: "PROP-NO-EXISTE", input: { action: "rechazar", reason: "No va." } });
  assert.deepEqual(missing, { ok: false, status: 404, error: "La propuesta no existe." });
  assert.deepEqual(await stateOf(db), before);
});

test("bloqueo por rol: administración y proveedor no deciden una propuesta de terreno", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const proposal = await currentProposal(db);
  const before = await stateOf(db);
  for (const actor of [ana, rosa]) {
    for (const proposalId of [proposal.proposalId, "PROP-NO-EXISTE"]) {
      const denied = await decideProposal({ db, actor, proposalId, input: { action: "aprobar", reason: "Apruebo la propuesta." } });
      assert.equal(!denied.ok && denied.status, 403);
    }
  }
  assert.deepEqual(await stateOf(db), before);
});

test("pausa (RN18): con el agente en pausa la decisión se bloquea y la bandeja lo muestra", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const proposal = await currentProposal(db);
  assert.equal((await pause(db)).ok, true);
  const before = await stateOf(db);

  const blocked = await decideProposal({ db, actor: carla, proposalId: proposal.proposalId, input: { action: "aprobar", reason: "Apruebo la propuesta." } });
  assert.deepEqual(blocked, { ok: false, status: 409, error: "El agente está en pausa." });
  assert.deepEqual(await stateOf(db), before);

  const { notifications, agentPaused } = await inbox(db);
  assert.equal(agentPaused, true);
  assert.equal(notifications[0].kind, "agent_paused");
  assert.equal(notifications[0].title, "Ana pausó el agente");
  assert.equal(notifications[1].status, "blocked");
});

test("dos aprobaciones simultáneas: solo una queda registrada", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const proposal = await currentProposal(db);
  const approve = () => decideProposal({ db, actor: carla, proposalId: proposal.proposalId, input: { action: "aprobar", reason: "Apruebo la propuesta." } });
  const results = await Promise.all([approve(), approve()]);
  assert.deepEqual(results.map((result) => result.ok).sort(), [false, true]);
  assert.equal(await db.decisionEventRecord.count(), 1);
});

test("revisar después de corregir no repite la consulta al proveedor ni duplica la propuesta", async (t) => {
  const db = await temporaryWorksite(t);
  await review(db);
  const first = await currentProposal(db);
  assert.equal((await decideProposal({ db, actor: carla, proposalId: first.proposalId, input: { action: "corregir", frontId: "F-P4", reason: "Piso 4 bloqueado." } })).ok, true);
  const before = await stateOf(db);
  assert.deepEqual(await review(db), { ok: true, consultas: 0, compromisos: 0, propuestas: 0 });
  assert.deepEqual(await stateOf(db), before);
});
