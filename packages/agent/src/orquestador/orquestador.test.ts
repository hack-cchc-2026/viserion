// «Revisar ahora» y chat reconstruido contra SQLite real (base temporal con el esquema de S0)
// y un cliente falso del modelo: sin red ni costo. Escenarios «Revisión repetida», pausa (RN18),
// contingencia ante falla del modelo, «Reconstrucción» tras reinicio y reinicio de obra.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPrismaClient, type PrismaClient } from "@reagenda/db";
import type { ReadinessEvaluation, WorksiteSnapshot } from "@reagenda/db/contracts";
import { getCurrentWorksite, loadWorksite, resetWorksite } from "@reagenda/db/s0";
import { persistProposalReview } from "@reagenda/db/s4";
import { reviewProposal } from "@reagenda/engine/proposal-review";
import { compromisosDeLinea } from "../persistencia.ts";
import { compromisoVigente } from "../vigencia.ts";
import { modeloFalso, type RespuestaFalsa } from "../modelo-falso.ts";
import { construirConversacion } from "./conversacion.ts";
import { evaluarLinea } from "./evaluacion.ts";
import { sumarMinutos } from "./reloj.ts";
import { revisarObra } from "./revisar.ts";
import obraCargada from "../../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import faltanteEsperado from "../../../db/src/contracts/mocks/caso-cero-ptab/02-faltante-por-bloque.json" with { type: "json" };
import respuestaInterpretada from "../../../db/src/contracts/mocks/caso-cero-ptab/03-respuesta-interpretada.json" with { type: "json" };

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../db");
const admin = { actorId: "ACT-ADMIN", role: "admin" as const };
const carla = { actorId: "ACT-TERRENO", role: "site_manager" as const, workId: "OBRA-CASO-CERO" };

// Salida grabada del modelo para el texto del guion (mock 03).
const salidaRosa = {
  tramos: [
    { quantity: 70, unit: "planchas", date: "2026-12-16", time: null, tentative: false },
    { quantity: 50, unit: "planchas", date: "2026-12-21", time: null, tentative: false },
  ],
  instruccionesAjenas: [],
};

function modelo(respuesta: RespuestaFalsa = { salida: salidaRosa }) {
  const { modelo: falso, estado } = modeloFalso(respuesta);
  return { cliente: falso, estado };
}

async function obraTemporal(t: { after: (fn: () => Promise<void>) => void }) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "leadway-orq-"));
  const url = `file:${path.join(dir, "prueba.db")}`;
  execFileSync(path.join(dbDir, "node_modules/.bin/prisma"), ["db", "push"], { cwd: dbDir, env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
  const clientes: PrismaClient[] = [];
  const abrir = () => {
    const c = createPrismaClient(url);
    clientes.push(c);
    return c;
  };
  t.after(async () => {
    for (const c of clientes) await c.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  });
  const db = abrir();
  assert.equal((await loadWorksite(obraCargada as WorksiteSnapshot, admin, db)).status, 200);
  return { db, abrir };
}

const resumen = (e: { kind: string; occurredAt: string; authorId?: string }) => `${e.occurredAt.slice(11, 16)} ${e.kind}${e.authorId ? `:${e.authorId}` : ""}`;

test("revisar: consulta a Rosa, interpreta su respuesta, calcula la cuenta y propone; el chat lo muestra en orden", async (t) => {
  const { db } = await obraTemporal(t);
  const { cliente, estado } = modelo();
  const r = await revisarObra({ db, modelo: cliente, actor: carla, respuestasGuionadas: true });
  assert.deepEqual(r, { ok: true, consultas: 1, compromisos: 1, propuestas: 1 });
  assert.equal(estado.llamadas, 1);
  assert.equal((await getCurrentWorksite(carla.workId, db))!.revision, 2, "la respuesta abre la revisión 2");

  const chat = (await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId }))!;
  assert.deepEqual(chat.entries.map(resumen), ["08:00 message:agent", "08:00 message:agent", "08:15 message:ACT-PROV", "08:16 shortage", "08:16 proposal"]);
  const [aviso, consulta, rosa, cuenta, propuesta] = chat.entries;
  // Aviso de S1 (InternalNotice) con los bloques, y luego la consulta de S3 sin repetir el aviso.
  assert.match(aviso.kind === "message" ? aviso.text : "", /OC-1043 no tienen despacho confirmado.*A1, A2, B1 y B2/);
  assert.equal(consulta.kind === "message" && consulta.text, "Le pregunto a Rosa por la OC-1043: 120 planchas de P-TAB para el jueves 17 y viernes 18.");
  assert.equal(await db.internalNotice.count(), 1);
  assert.equal(rosa.kind === "message" && rosa.text, respuestaInterpretada.original);
  assert.ok(cuenta.kind === "shortage" && propuesta.kind === "proposal");
  // El compromiso y la cuenta coinciden con los ejemplos de S0 (mocks 03 y 02).
  assert.deepEqual(cuenta.commitment, respuestaInterpretada);
  const esperado = faltanteEsperado as ReadinessEvaluation;
  const bloques = (e: ReadinessEvaluation) => e.shortages.map((b) => [b.assignmentId, b.coveredByStock, b.coveredByProjection, b.shortageQuantity]);
  assert.deepEqual(bloques(cuenta.evaluation), bloques(esperado));
  assert.equal(cuenta.evaluation.revision, 2);
  assert.match(cuenta.text, /viernes 18 faltan 50 planchas/);
  assert.equal(propuesta.proposal.recommendedFrontId, "F-P4");
  assert.deepEqual(propuesta.proposal.affectedAssignments, ["TB3", "TB4"]);
  assert.equal(propuesta.proposal.status, "propuesta");
  assert.equal(chat.planVersion, 1, "revisar no cambia el plan");
});

test("revisión repetida: no repite consulta, respuesta, cuenta ni propuesta, y no vuelve a llamar al modelo", async (t) => {
  const { db } = await obraTemporal(t);
  const { cliente, estado } = modelo();
  await revisarObra({ db, modelo: cliente, actor: carla, respuestasGuionadas: true });
  const antes = await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId });
  assert.deepEqual(await revisarObra({ db, modelo: cliente, actor: carla, respuestasGuionadas: true }), { ok: true, consultas: 0, compromisos: 0, propuestas: 0 });
  assert.equal(estado.llamadas, 1);
  assert.deepEqual(await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId }), antes);
});

test("en pausa no consulta ni llama al modelo, responde 409 y deja el bloqueo visible (RN18)", async (t) => {
  const { db } = await obraTemporal(t);
  await db.work.update({ where: { workId: carla.workId }, data: { agentPaused: true } });
  const { cliente, estado } = modelo();
  const r = await revisarObra({ db, modelo: cliente, actor: carla, respuestasGuionadas: true });
  assert.equal(!r.ok && r.status, 409);
  assert.equal(estado.llamadas, 0);
  assert.equal(await db.deliveryCommitmentRecord.count(), 0);
  const chat = (await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId }))!;
  assert.equal(chat.agentPaused, true);
  assert.deepEqual(chat.entries.map((e) => (e.kind === "message" ? e.text : e.kind)), ["No se consultó al proveedor por la OC-1043: el agente está en pausa."]);
});

test("falla del modelo: 503, no guarda compromiso ni sube la revisión; al reintentar completa sin repetir la consulta", async (t) => {
  const { db } = await obraTemporal(t);
  const caido = modelo({ rechazo: true });
  const r = await revisarObra({ db, modelo: caido.cliente, actor: carla, respuestasGuionadas: true });
  assert.equal(!r.ok && r.status, 503);
  assert.equal(await db.deliveryCommitmentRecord.count(), 0);
  assert.equal((await getCurrentWorksite(carla.workId, db))!.revision, 1);
  const bien = modelo();
  assert.deepEqual(await revisarObra({ db, modelo: bien.cliente, actor: carla, respuestasGuionadas: true }), { ok: true, consultas: 0, compromisos: 1, propuestas: 1 });
  assert.equal(await db.auditEventRecord.count({ where: { category: "consulta" } }), 1);
});

test("respuesta ambigua: no cambia la revisión ni propone, y el chat dice que lo confirmado no cambia", async (t) => {
  const { db } = await obraTemporal(t);
  const ambigua = modelo({ salida: { tramos: [{ ...salidaRosa.tramos[0], tentative: true }], instruccionesAjenas: [] } });
  assert.deepEqual(await revisarObra({ db, modelo: ambigua.cliente, actor: carla, respuestasGuionadas: true }), { ok: true, consultas: 1, compromisos: 1, propuestas: 0 });
  assert.equal((await getCurrentWorksite(carla.workId, db))!.revision, 1);
  const chat = (await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId }))!;
  assert.equal(chat.entries.length, 4);
  assert.match(chat.entries[3].kind === "message" ? chat.entries[3].text : "", /^No tomé la respuesta de Rosa: .* Lo confirmado no cambia\.$/);
});

test("reconstrucción: tras reiniciar la aplicación el chat es el mismo; tras reiniciar la obra queda vacío y se puede revisar de nuevo", async (t) => {
  const { db, abrir } = await obraTemporal(t);
  await revisarObra({ db, modelo: modelo().cliente, actor: carla, respuestasGuionadas: true });
  const antes = await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId });
  assert.deepEqual(await construirConversacion({ db: abrir(), workId: carla.workId, viewerActorId: carla.actorId }), antes);

  assert.equal((await resetWorksite({ workId: carla.workId, ...admin, reason: "Ensayo" }, db)).status, 200);
  assert.deepEqual((await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId }))!.entries, []);
  assert.deepEqual(await revisarObra({ db, modelo: modelo().cliente, actor: carla, respuestasGuionadas: true }), { ok: true, consultas: 1, compromisos: 1, propuestas: 1 });
});

test("solo administración y terreno revisan; una obra sin cargar responde 404", async (t) => {
  const { db } = await obraTemporal(t);
  const rosa = await revisarObra({ db, modelo: modelo().cliente, actor: { actorId: "ACT-PROV", role: "supplier", workId: carla.workId } });
  assert.equal(!rosa.ok && rosa.status, 403);
  const otra = await revisarObra({ db, modelo: modelo().cliente, actor: { ...carla, workId: "OBRA-NO-EXISTE" } });
  assert.equal(!otra.ok && otra.status, 404);
});

test("respuesta parcial: el compromiso no aumenta existencias, no reserva ni cambia el plan", async (t) => {
  const { db } = await obraTemporal(t);
  const inventario = () => db.inventoryRecord.findMany({ where: { workId: carla.workId }, orderBy: { materialId: "asc" } });
  const antes = await inventario();
  const planteado = await db.work.findUniqueOrThrow({ where: { workId: carla.workId }, select: { planVersion: true } });
  assert.deepEqual(await revisarObra({ db, modelo: modelo().cliente, actor: carla, respuestasGuionadas: true }), { ok: true, consultas: 1, compromisos: 1, propuestas: 1 });
  assert.deepEqual(await inventario(), antes, "stock físico, retiros y reservas sin cambios");
  assert.equal(antes.find((i) => i.materialId === "MAT-PLANCHA-YC")?.onHand, 0, "las planchas siguen en cero");
  assert.equal((await db.work.findUniqueOrThrow({ where: { workId: carla.workId } })).planVersion, planteado.planVersion);
});

test("responsable incierto: pregunta adentro a terreno, sin contactar al proveedor, sin llamar al modelo ni proponer", async (t) => {
  const sinProveedor = structuredClone(obraCargada) as WorksiteSnapshot;
  const linea = sinProveedor.purchaseOrderLines.find((l) => l.lineId === "OC-1043-L1")!;
  linea.supplierId = null;
  const dir = mkdtempSync(path.join(os.tmpdir(), "leadway-orq-"));
  const url = `file:${path.join(dir, "prueba.db")}`;
  execFileSync(path.join(dbDir, "node_modules/.bin/prisma"), ["db", "push"], { cwd: dbDir, env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
  const db = createPrismaClient(url);
  t.after(async () => {
    await db.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  });
  assert.equal((await loadWorksite(sinProveedor, admin, db)).status, 200);

  const { cliente, estado } = modelo();
  const r = await revisarObra({ db, modelo: cliente, actor: carla, respuestasGuionadas: true });
  assert.deepEqual(r, { ok: true, consultas: 1, compromisos: 0, propuestas: 0 });
  assert.equal(estado.llamadas, 0);
  const eventos = await db.auditEventRecord.findMany({ where: { category: "consulta" } });
  assert.deepEqual(eventos.map((e) => e.action), ["solicitar_aclaracion_interna"]);
  assert.equal(await db.alternativeProposalRecord.count(), 0, "sin OC con proveedor no se presume faltante");

  const chat = (await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId }))!;
  assert.equal(chat.entries.length, 2, "aviso de S1 y pregunta interna");
  const pregunta = chat.entries[1];
  assert.ok(pregunta.kind === "message" && pregunta.authorId === "agent");
  assert.match(pregunta.text, /^Carla, para la OC-1043 .* no sabemos a quién consultar el despacho\. La línea no tiene proveedor identificado\. ¿Quién es el responsable\?$/);
  // Revisar de nuevo no repite la pregunta interna (RN9).
  assert.deepEqual(await revisarObra({ db, modelo: cliente, actor: carla, respuestasGuionadas: true }), { ok: true, consultas: 0, compromisos: 0, propuestas: 0 });
});

// Decisión de terreno con las mismas piezas que el servicio de S4 de app-web: motor puro y
// persistencia de S0, con la hora simulada un minuto después de la propuesta que se decide.
async function decidir(db: PrismaClient, proposalId: string, comando: { action: "corregir"; frontId: string; reason: string } | { action: "aprobar"; reason: string }) {
  const obra = (await getCurrentWorksite(carla.workId, db))!;
  const fila = await db.alternativeProposalRecord.findUniqueOrThrow({ where: { proposalId } });
  const propuesta = {
    contractVersion: "1.1" as const,
    proposalId: fila.proposalId,
    workId: fila.workId,
    revision: fila.revision,
    workItemId: fila.workItemId,
    affectedAssignments: JSON.parse(fila.affectedAssignmentsJson),
    recommendedFrontId: fila.recommendedFrontId,
    alternatives: JSON.parse(fila.alternativesJson),
    status: fila.status as "propuesta",
    reasons: JSON.parse(fila.reasonsJson),
    evidence: JSON.parse(fila.evidenceJson),
  };
  const vigente = compromisoVigente(await compromisosDeLinea(db, obra.workId, "OC-1043-L1"));
  const evaluacion = evaluarLinea(obra, "OC-1043-L1", vigente, { revision: obra.revision, evaluatedAt: obra.simulatedNow })!;
  const ultimo = Date.parse(propuesta.evidence.observedAt) > Date.parse(obra.simulatedNow) ? propuesta.evidence.observedAt : obra.simulatedNow;
  const r = reviewProposal(obra, evaluacion, propuesta, { actorId: carla.actorId, workId: obra.workId }, {
    ...comando,
    eventId: `EVT-DEC-${comando.action.toUpperCase()}`,
    occurredAt: sumarMinutos(ultimo, 1),
  });
  if (!r.ok) throw new Error(r.reason);
  assert.equal(
    await persistProposalReview(db, {
      snapshot: r.snapshot,
      proposal: r.proposal,
      decision: r.decision,
      replacement: r.replacement,
      correctedFrontId: comando.action === "corregir" ? comando.frontId : undefined,
    }),
    "guardada",
  );
  return r;
}

test("decisiones en el chat: corrección del piso 4, propuesta del piso 6 y aprobación con pedido de conformidad a Luis", async (t) => {
  const { db, abrir } = await obraTemporal(t);
  await revisarObra({ db, modelo: modelo().cliente, actor: carla, respuestasGuionadas: true });
  const correccion = await decidir(db, "PROP-P-TAB-R2", { action: "corregir", frontId: "F-P4", reason: "El piso 4 está bloqueado por eléctricos." });
  assert.equal(correccion.replacement?.recommendedFrontId, "F-P6");
  await decidir(db, correccion.replacement!.proposalId, { action: "aprobar", reason: "El piso 6 está liberado." });

  const chat = (await construirConversacion({ db, workId: carla.workId, viewerActorId: carla.actorId }))!;
  assert.deepEqual(chat.entries.slice(4).map(resumen), [
    "08:16 proposal",
    "08:17 message:ACT-TERRENO",
    "08:17 proposal",
    "08:18 message:ACT-TERRENO",
    "08:18 message:agent",
  ]);
  const [primera, motivo, reemplazo, aprobacion, pedido] = chat.entries.slice(4);
  assert.ok(primera.kind === "proposal" && primera.proposal.status === "invalidada");
  assert.equal(motivo.kind === "message" && motivo.text, "El piso 4 está bloqueado por eléctricos.");
  assert.ok(reemplazo.kind === "proposal" && reemplazo.proposal.recommendedFrontId === "F-P6" && reemplazo.proposal.status === "espera_conformidad");
  assert.equal(reemplazo.text, "Entendido, descarto el piso 4. Revisé de nuevo los frentes y te propongo otro:");
  assert.equal(aprobacion.kind === "message" && aprobacion.text, "El piso 6 está liberado.");
  assert.equal(pedido.kind === "message" && pedido.text, "Listo. Le pedí conformidad a Luis, subcontratista de la cuadrilla. El plan no cambia hasta que confirme.");
  assert.equal(chat.planVersion, 1, "el plan no cambia hasta la conformidad");

  // Reconstrucción: con otra conexión se distinguen la respuesta, la cuenta, las propuestas y la autorización.
  assert.deepEqual(await construirConversacion({ db: abrir(), workId: carla.workId, viewerActorId: carla.actorId }), chat);
});
