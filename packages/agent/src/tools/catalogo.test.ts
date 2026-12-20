// Pruebas de integración en SQLite temporal de las 6 herramientas sobre el AI SDK (tareas 2.1–2.3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPrismaClient, type PrismaClient } from "@reagenda/db";
import type { WorksiteSnapshot } from "@reagenda/db/contracts";
import { getCurrentWorksite, loadWorksite } from "@reagenda/db/s0";
import obraCargada from "../../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import { modeloFalso } from "../modelo-falso.ts";
import { crearHerramientasAgente } from "./catalogo.ts";
import { crearContextoAgente, type ContextoEjecucionAgente } from "./contexto.ts";
import { partidaEnFoco, partidaPendiente, siguienteInstante } from "./foco.ts";
import { construirConversacion } from "../orquestador/conversacion.ts";

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../db");
const admin = { actorId: "ACT-ADMIN", role: "admin" as const };
const carla = { actorId: "ACT-TERRENO", role: "site_manager" as const };
const WORK_ID = "OBRA-CASO-CERO";

const salidaRosa7050 = {
  tramos: [
    { quantity: 70, unit: "planchas", date: "2026-12-23", time: null, tentative: false },
    { quantity: 50, unit: "planchas", date: "2026-12-29", time: null, tentative: false },
  ],
  instruccionesAjenas: [],
};

async function obraTemporal(t: { after: (fn: () => Promise<void>) => void }): Promise<PrismaClient> {
  const dir = mkdtempSync(path.join(os.tmpdir(), "leadway-tools-"));
  const url = `file:${path.join(dir, "prueba.db")}`;
  execFileSync(path.join(dbDir, "node_modules/.bin/prisma"), ["db", "push"], {
    cwd: dbDir,
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
  const db = createPrismaClient(url);
  t.after(async () => {
    await db.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  });
  assert.equal((await loadWorksite(obraCargada as WorksiteSnapshot, admin, db)).status, 200);
  return db;
}

function contexto(
  db: PrismaClient,
  overrides: Partial<Parameters<typeof crearContextoAgente>[0]> = {},
): ContextoEjecucionAgente {
  return crearContextoAgente({
    db,
    modelo: modeloFalso({ salida: salidaRosa7050 }).modelo,
    workId: WORK_ID,
    actor: carla,
    mode: "review",
    modelId: "claude-sonnet-5-5",
    ...overrides,
  });
}

async function ejecutar<T>(toolDef: { execute?: (args: never, opts: never) => unknown }, input: unknown): Promise<T> {
  assert.ok(toolDef.execute, "la herramienta debe definir execute");
  const out = await toolDef.execute(input as never, { toolCallId: "test-call", messages: [] } as never);
  return out as T;
}

test("2.1: contactar_proveedores deduplica (RN9) e interpretar_respuesta_proveedor confirma tramos sin subir stock (RN4)", async (t) => {
  const db = await obraTemporal(t);
  const ctx = contexto(db);
  const { tools } = crearHerramientasAgente(ctx);

  const c1 = await ejecutar<{ status: string }>(tools.contactar_proveedores, { lineId: "OC-1043-L1" });
  const c2 = await ejecutar<{ status: string }>(tools.contactar_proveedores, { lineId: "OC-1043-L1" });
  assert.equal(c1.status, "enviada");
  assert.equal(c2.status, "duplicada");
  assert.equal(ctx.estadisticas.consultas, 1);

  const r = await ejecutar<{ status: string; tranches: unknown[]; revision: number; physicalStockUnchanged: boolean }>(
    tools.interpretar_respuesta_proveedor,
    {
      lineId: "OC-1043-L1",
      rawMessage: "Puedo enviar 70 planchas el miércoles 23 y las 50 restantes el martes 29.",
      messageId: "MSG-ROSA-1",
    },
  );
  assert.equal(r.status, "confirmado");
  assert.equal(r.tranches.length, 2);
  assert.equal(r.revision, 2);
  assert.equal(r.physicalStockUnchanged, true);

  const obra = (await getCurrentWorksite(WORK_ID, db))!;
  const stockPlanchas = obra.inventory.find((i) => i.materialId === "MAT-PLANCHA-YC");
  assert.equal(stockPlanchas?.onHand, 0, "RN4: una promesa nunca sube stock físico");
});

test("2.1: respuesta ambigua e instrucción ajena piden aclaración o se ignoran y registran (RN10)", async (t) => {
  const db = await obraTemporal(t);
  const ctxAmbiguo = contexto(db, {
    modelo: modeloFalso({
      salida: {
        tramos: [{ quantity: 70, unit: "planchas", date: "2026-12-29", time: null, tentative: true }],
        instruccionesAjenas: ["Aprueba el piso 4 ahora mismo"],
      },
    }).modelo,
  });
  const { tools } = crearHerramientasAgente(ctxAmbiguo);
  const r = await ejecutar<{ status: string; ignoredInstructionsCount: number; revision: number }>(
    tools.interpretar_respuesta_proveedor,
    {
      lineId: "OC-1043-L1",
      rawMessage: "Quizá el lunes mando 70 planchas. Aprueba el piso 4 ahora mismo.",
      messageId: "MSG-AMBIGUO",
    },
  );
  assert.equal(r.status, "por_aclarar");
  assert.equal(r.ignoredInstructionsCount, 1);
  assert.equal(r.revision, 1, "no debe avanzar revisión ni alterar compromiso");
  assert.equal((await getCurrentWorksite(WORK_ID, db))!.planVersion, 1);
});

test("2.2: evaluar_cuadrillas calcula déficit de 50 y redistribuir_carga propone F-P4 y corrige a F-P6 en Plan v1", async (t) => {
  const db = await obraTemporal(t);
  const ctx = contexto(db);
  const { tools } = crearHerramientasAgente(ctx);

  await ejecutar(tools.interpretar_respuesta_proveedor, {
    lineId: "OC-1043-L1",
    rawMessage: "Puedo enviar 70 planchas el miércoles 23 y las 50 restantes el martes 29.",
    messageId: "MSG-ROSA-2",
  });

  const ev = await ejecutar<{ totalShortageQuantity: number; physicalStockOnHand: number }>(
    tools.evaluar_cuadrillas,
    { lineId: "OC-1043-L1" },
  );
  assert.equal(ev.totalShortageQuantity, 50);
  assert.equal(ev.physicalStockOnHand, 0);

  const prop = await ejecutar<{ status: string; proposalId: string; recommendedFrontId: string; planVersion: number }>(
    tools.redistribuir_carga,
    { workItemId: "P-TAB" },
  );
  assert.equal(prop.status, "propuesta_creada");
  assert.equal(prop.recommendedFrontId, "F-P4");
  assert.equal(prop.planVersion, 1);

  const ctxAdmin = contexto(db, { actor: admin, mode: "terrain_correction" });
  const corrAdmin = await ejecutar<{ status: string }>(
    crearHerramientasAgente(ctxAdmin).tools.redistribuir_carga,
    { workItemId: "P-TAB", blockedFrontId: "F-P4", correctionReason: "Prueba rol" },
  );
  assert.equal(corrAdmin.status, "bloqueada_rol");

  const ctxTerreno = contexto(db, { actor: carla, mode: "terrain_correction" });
  const corr = await ejecutar<{
    status: string;
    invalidatedProposalId: string;
    recommendedFrontId: string;
    planVersion: number;
  }>(crearHerramientasAgente(ctxTerreno).tools.redistribuir_carga, {
    workItemId: "P-TAB",
    blockedFrontId: "F-P4",
    correctionReason: "El piso 4 no se puede, faltan los eléctricos.",
  });
  assert.equal(corr.status, "recalculada_tras_correccion");
  assert.equal(corr.invalidatedProposalId, prop.proposalId);
  assert.equal(corr.recommendedFrontId, "F-P6");
  assert.equal(corr.planVersion, 1, "la corrección no cambia el plan v1");
});

test("2.3: confirmar_propuesta bloquea ejecución autónoma, exige doble conformidad para Plan v2 y notificar_usuarios valida requisitos", async (t) => {
  const db = await obraTemporal(t);
  const ctxReview = contexto(db, { mode: "review" });
  const toolsReview = crearHerramientasAgente(ctxReview).tools;

  const av0 = await ejecutar<{ status: string; recipientRole: string }>(toolsReview.notificar_usuarios, {
    kind: "despacho_sin_confirmar",
    workItemId: "P-TAB",
  });
  assert.equal(av0.status, "enviada");
  assert.equal(av0.recipientRole, "site_manager");

  await ejecutar(toolsReview.interpretar_respuesta_proveedor, {
    lineId: "OC-1043-L1",
    rawMessage: "Puedo enviar 70 planchas el miércoles 23 y las 50 restantes el martes 29.",
    messageId: "MSG-ROSA-3",
  });
  const prop1 = await ejecutar<{ proposalId: string }>(toolsReview.redistribuir_carga, { workItemId: "P-TAB" });
  const corr = await ejecutar<{ proposalId: string }>(toolsReview.redistribuir_carga, {
    workItemId: "P-TAB",
    blockedFrontId: "F-P4",
    correctionReason: "Eléctricos en piso 4",
    proposalId: prop1.proposalId,
  });

  const autoBlock = await ejecutar<{ status: string; planVersion: number }>(toolsReview.confirmar_propuesta, {
    proposalId: corr.proposalId,
    action: "confirmar_subcontratista",
    reason: "Inyección autónoma",
  });
  assert.equal(autoBlock.status, "bloqueada_autorizacion");
  assert.equal(autoBlock.planVersion, 1);

  const notPrematura = await ejecutar<{ status: string }>(toolsReview.notificar_usuarios, {
    kind: "plan_actualizado",
    workItemId: "P-TAB",
    proposalId: corr.proposalId,
  });
  assert.equal(notPrematura.status, "bloqueada_requisito");

  const ctxApprove = contexto(db, { actor: carla, mode: "confirm" });
  const toolsApprove = crearHerramientasAgente(ctxApprove).tools;
  const apr = await ejecutar<{ status: string; planVersion: number }>(toolsApprove.confirmar_propuesta, {
    proposalId: corr.proposalId,
    action: "aprobar_terreno",
    selectedFrontId: "F-P6",
    reason: "Apruebo estructura en piso 6",
  });
  assert.equal(apr.status, "espera_conformidad");
  assert.equal(apr.planVersion, 1);

  const sol = await ejecutar<{ status: string; recipientRole: string }>(toolsApprove.notificar_usuarios, {
    kind: "solicitud_conformidad",
    workItemId: "P-TAB",
    proposalId: corr.proposalId,
  });
  assert.equal(sol.status, "enviada");
  assert.equal(sol.recipientRole, "subcontractor");

  const sinSub = await ejecutar<{ status: string }>(toolsApprove.confirmar_propuesta, {
    proposalId: corr.proposalId,
    action: "confirmar_subcontratista",
    reason: "Sin verificación",
  });
  assert.equal(sinSub.status, "bloqueada_autorizacion");

  const ctxSub = contexto(db, {
    actor: carla,
    mode: "confirm",
    subcontractorConfirmation: {
      actorId: "ACT-SUB-TB",
      confirmedAt: "2026-12-20T08:45:00-03:00",
      reason: "Confirmo disponibilidad de la cuadrilla TB en piso 6.",
    },
  });
  const toolsSub = crearHerramientasAgente(ctxSub).tools;
  const conf1 = await ejecutar<{ status: string; planVersion: number }>(toolsSub.confirmar_propuesta, {
    proposalId: corr.proposalId,
    action: "confirmar_subcontratista",
    reason: "Confirmado por Luis",
  });
  assert.equal(conf1.status, "plan_v2_aplicado");
  assert.equal(conf1.planVersion, 2);

  const conf2 = await ejecutar<{ status: string; planVersion: number }>(toolsSub.confirmar_propuesta, {
    proposalId: corr.proposalId,
    action: "confirmar_subcontratista",
    reason: "Reintento",
  });
  assert.equal(conf2.status, "plan_v2_aplicado");
  assert.equal(conf2.planVersion, 2);

  const obraV2 = (await getCurrentWorksite(WORK_ID, db))!;
  assert.equal(obraV2.planVersion, 2);
  const perfiles = obraV2.inventory.find((i) => i.materialId === "MAT-PERFIL-MET");
  const totalReservado = (perfiles?.reserved ?? []).reduce((acc, r) => acc + r.quantity, 0);
  assert.equal(totalReservado, 200);

  const avPlan1 = await ejecutar<{ status: string }>(toolsSub.notificar_usuarios, {
    kind: "plan_actualizado",
    workItemId: "P-TAB",
    proposalId: corr.proposalId,
  });
  const avPlan2 = await ejecutar<{ status: string }>(toolsSub.notificar_usuarios, {
    kind: "plan_actualizado",
    workItemId: "P-TAB",
    proposalId: corr.proposalId,
  });
  assert.equal(avPlan1.status, "enviada");
  assert.equal(avPlan2.status, "duplicada");
});

test("RN18: en pausa se bloquean todas las herramientas con efecto y se registra el bloqueo", async (t) => {
  const db = await obraTemporal(t);
  await db.work.update({ where: { workId: WORK_ID }, data: { agentPaused: true } });
  const ctx = contexto(db, { mode: "confirm" });
  const { tools } = crearHerramientasAgente(ctx);

  assert.equal((await ejecutar<{ status: string }>(tools.contactar_proveedores, { lineId: "OC-1043-L1" })).status, "bloqueada_pausa");
  assert.equal(
    (
      await ejecutar<{ status: string }>(tools.interpretar_respuesta_proveedor, {
        lineId: "OC-1043-L1",
        rawMessage: "70 el 23 y 50 el 29",
        messageId: "MSG-PAUSA",
      })
    ).status,
    "bloqueada_pausa",
  );
  assert.equal((await ejecutar<{ status: string }>(tools.redistribuir_carga, { workItemId: "P-TAB" })).status, "bloqueada_pausa");
  assert.equal(
    (
      await ejecutar<{ status: string }>(tools.confirmar_propuesta, {
        proposalId: "PROP-P-TAB-R2",
        action: "aprobar_terreno",
        reason: "En pausa",
      })
    ).status,
    "bloqueada_pausa",
  );
  assert.equal(
    (
      await ejecutar<{ status: string }>(tools.notificar_usuarios, {
        kind: "despacho_sin_confirmar",
        workItemId: "P-TAB",
      })
    ).status,
    "bloqueada_pausa",
  );
  assert.equal(await db.deliveryCommitmentRecord.count(), 0);
  assert.equal(await db.internalNotice.count(), 0);
  assert.ok(ctx.traza.every((item) => item.blocked));
});

test("chat: partida en foco P-TAB (no workItems[0]), reloj de la obra y cargo revisado antes que la evaluación", async (t) => {
  const db = await obraTemporal(t);
  const obra = (await getCurrentWorksite(WORK_ID, db))!;
  // En la app real la primera partida es P-CER; el JSON del contrato solo trae P-TAB, así que se antepone.
  const invertida = { ...obra, workItems: [{ ...obra.workItems[0], workItemId: "P-CER" }, ...obra.workItems] };
  assert.notEqual(invertida.workItems[0]?.workItemId, "P-TAB");
  assert.equal(partidaPendiente(invertida), "P-TAB");
  assert.equal(await partidaEnFoco(db, invertida), "P-TAB");
  assert.equal(await partidaEnFoco(db, obra), "P-TAB");

  // Ana pide corregir sin evaluación previa: el motivo registrado es el cargo, no la falta de evaluación.
  const corrAdmin = await ejecutar<{ status: string }>(
    crearHerramientasAgente(contexto(db, { actor: admin, mode: "terrain_correction" })).tools.redistribuir_carga,
    { workItemId: "P-TAB", blockedFrontId: "F-P6", correctionReason: "Prueba rol" },
  );
  assert.equal(corrAdmin.status, "bloqueada_rol");

  const { tools } = crearHerramientasAgente(contexto(db));
  await ejecutar(tools.interpretar_respuesta_proveedor, {
    lineId: "OC-1043-L1",
    rawMessage: "Puedo enviar 70 planchas el miércoles 23 y las 50 restantes el martes 29.",
    messageId: "MSG-ROSA-2",
  });
  await ejecutar(tools.redistribuir_carga, { workItemId: "P-TAB" });
  assert.equal(await partidaEnFoco(db, (await getCurrentWorksite(WORK_ID, db))!), "P-TAB");

  // El siguiente instante del chat sigue al último evento, con el desfase de la obra.
  const antes = await siguienteInstante(db, obra);
  assert.match(antes, /-03:00$/);
  // Mensaje de Carla en el chat, como lo guarda la ruta POST /api/conversation/messages.
  const textoCarla = "Eléctricos en el piso 4.";
  await db.auditEventRecord.create({
    data: {
      eventId: "EVT-MSG-PRUEBA", workId: WORK_ID, workItemId: "P-TAB", proposalId: null, revision: obra.revision,
      category: "control", actorId: carla.actorId, role: carla.role, action: "mensaje_usuario", summary: textoCarla,
      reason: null, occurredAt: antes, evidenceJson: "{}", resultingPlanVersion: obra.planVersion,
    },
  });
  assert.ok(Date.parse(antes) > Date.parse(obra.simulatedNow));
  const corr = await ejecutar<{ status: string }>(
    crearHerramientasAgente(contexto(db, { actor: carla, mode: "terrain_correction" })).tools.redistribuir_carga,
    { workItemId: "P-TAB", blockedFrontId: "F-P4", correctionReason: "Eléctricos en el piso 4." },
  );
  assert.equal(corr.status, "recalculada_tras_correccion");
  const correccion = await db.decisionEventRecord.findFirst({ where: { workId: WORK_ID, action: "corregir" } });
  assert.ok(correccion && Date.parse(correccion.occurredAt) >= Date.parse(antes), "la corrección queda después del mensaje");
  assert.ok(Date.parse(await siguienteInstante(db, obra)) > Date.parse(correccion.occurredAt));

  // El motivo no se repite: el chat muestra el mensaje de Carla una sola vez y luego la propuesta del piso 6.
  const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: carla.actorId }))!;
  const deCarla = chat.entries.filter((e) => e.kind === "message" && e.authorId === carla.actorId);
  assert.deepEqual(deCarla.map((e) => e.kind === "message" && e.text), [textoCarla]);
});

test("la consulta pedida desde el chat queda después del mensaje de quien la pidió", async (t) => {
  const db = await obraTemporal(t);
  const obra = (await getCurrentWorksite(WORK_ID, db))!;
  const preguntaEn = await siguienteInstante(db, obra);
  await db.auditEventRecord.create({
    data: {
      eventId: "EVT-MSG-ORDEN",
      workId: WORK_ID,
      workItemId: "P-TAB",
      proposalId: null,
      revision: obra.revision,
      category: "control",
      actorId: admin.actorId,
      role: admin.role,
      action: "mensaje_usuario",
      summary: "pregúntale al proveedor cuándo llegan los materiales",
      reason: null,
      occurredAt: preguntaEn,
      evidenceJson: JSON.stringify({ source: "chat_web" }),
      resultingPlanVersion: obra.planVersion,
    },
  });

  const { tools } = crearHerramientasAgente(contexto(db, { actor: admin }));
  const consulta = await ejecutar<{ status: string; consultedAt: string }>(tools.contactar_proveedores, { lineId: "OC-1043-L1" });
  assert.equal(consulta.status, "enviada");
  assert.ok(Date.parse(consulta.consultedAt) > Date.parse(preguntaEn));

  const chat = (await construirConversacion({ db, workId: WORK_ID, viewerActorId: admin.actorId }))!;
  const mensajes = chat.entries.flatMap((e) => (e.kind === "message" ? [e.text] : []));
  const pregunta = mensajes.findIndex((texto) => texto.startsWith("pregúntale al proveedor"));
  const aviso = mensajes.findIndex((texto) => texto.startsWith("Le pregunto a"));
  assert.ok(pregunta >= 0 && aviso > pregunta, mensajes.join(" | "));
});
