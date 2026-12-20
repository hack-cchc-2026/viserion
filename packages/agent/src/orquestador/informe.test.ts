// present-site-manager-briefing 2.1, 2.2 y 3.1: revisión terminada, pasos visibles e informe de la obra.
// Todo con runner simulado y envío falso: sin modelo real ni red.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPrismaClient, type PrismaClient } from "@reagenda/db";
import type { WorksiteSnapshot } from "@reagenda/db/contracts";
import { loadWorksite } from "@reagenda/db/s0";
import obraCargada from "../../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import { modeloFalso } from "../modelo-falso.ts";
import { NOMBRES_HERRAMIENTAS } from "../tools/contexto.ts";
import { ejecutarAgenteConHerramientas, type CorredorHerramientas } from "../tools/ejecutor.ts";
import { construirInforme, huellaPartidas, type PartidaInforme } from "./informe.ts";
import { grupoDelPaso, textoDelPaso, type PasoRevision } from "./pasos-revision.ts";
import { ACCION_REVISION_FALLIDA, ACCION_REVISION_TERMINADA, revisarPreventivamente } from "./revision-preventiva.ts";

const dbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../db");
const WORK_ID = "OBRA-CASO-CERO";
const admin = { actorId: "ACT-ADMIN", role: "admin" as const };
const carla = { actorId: "ACT-TERRENO", role: "site_manager" as const, workId: WORK_ID };
const ana = { actorId: "ACT-ADMIN", role: "admin" as const };
const modelo = modeloFalso({ salida: { tramos: [], instruccionesAjenas: [] } }).modelo;
const opts = { toolCallId: "t", messages: [] } as never;

const enviado = async () => ({ ok: true as const, messageId: "wamid.prueba" });
const fallido = async () => ({ ok: false as const, motivo: "red" as const });

const partidas: PartidaInforme[] = [
  { workItemId: "P-TAB", status: "shortage", shortage: "120 planchas" },
  { workItemId: "P-CER", status: "shortage", shortage: "60 m²" },
  { workItemId: "P-PIN", status: "at_risk", shortage: "0 litros" },
];

async function obraTemporal(t: { after: (fn: () => Promise<void>) => void }): Promise<PrismaClient> {
  const dir = mkdtempSync(path.join(os.tmpdir(), "leadway-informe-"));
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

/** Lo que hace el agente sin respuesta del proveedor: avisa y consulta. */
const avisarYConsultar: CorredorHerramientas = async ({ herramientas }) => {
  await herramientas.notificar_usuarios.execute!({ kind: "despacho_sin_confirmar", workItemId: "P-TAB" }, opts);
  await herramientas.contactar_proveedores.execute!({ lineId: "OC-1043-L1" }, opts);
  return { textoFinal: "Avisé y consulté.", iteraciones: 2 };
};

const cierres = (db: PrismaClient, action: string) =>
  db.auditEventRecord.findMany({ where: { workId: WORK_ID, action }, orderBy: { createdAt: "asc" } });

test("2.2: cada herramienta y fase real tiene grupo y texto; los textos no nombran herramientas ni proveedores", () => {
  for (const nombre of NOMBRES_HERRAMIENTAS) {
    assert.notEqual(grupoDelPaso(nombre), null, `${nombre} sin grupo`);
    assert.doesNotMatch(textoDelPaso(nombre), /_|Rosa/);
  }
  for (const fase of ["despacho", "suministros", "avisos_internos"] as PasoRevision[]) assert.notEqual(grupoDelPaso(fase), null);
});

test("2.1 y 2.2: la revisión avisa sus pasos reales en orden y registra la revisión terminada con su origen", async (t) => {
  const db = await obraTemporal(t);
  const pasos: PasoRevision[] = [];
  const res = await revisarPreventivamente({
    db,
    modelo,
    actor: carla,
    runner: avisarYConsultar,
    origin: "entry",
    enviar: enviado,
    alAvanzar: (paso) => pasos.push(paso),
  });
  assert.equal(res.ok, true);
  // Las fases fijas van antes del bucle, y las herramientas en el orden en que se usaron.
  assert.equal(pasos[0], "despacho");
  assert.equal(pasos[1], "suministros");
  assert.deepEqual(pasos.slice(pasos.indexOf("agente")), ["agente", "notificar_usuarios", "contactar_proveedores"]);
  assert.equal(pasos.includes("redistribuir_carga"), false);

  const [evento] = await cierres(db, ACCION_REVISION_TERMINADA);
  assert.ok(evento);
  const obra = await db.work.findUniqueOrThrow({ where: { workId: WORK_ID } });
  assert.equal(evento.revision, obra.revision);
  assert.equal(evento.category, "control");
  const evidencia = JSON.parse(evento.evidenceJson);
  assert.equal(evidencia.origin, "entry");
  assert.equal(evidencia.requestedBy, carla.actorId);
  assert.deepEqual(evidencia.groups, ["compras", "bodega", "proveedores", "avisos"]);
});

test("2.1: en pausa no se registra revisión terminada ni se llama al modelo", async (t) => {
  const db = await obraTemporal(t);
  await db.work.update({ where: { workId: WORK_ID }, data: { agentPaused: true } });
  let llamado = false;
  const res = await revisarPreventivamente({
    db,
    modelo,
    actor: carla,
    runner: async () => {
      llamado = true;
      return { textoFinal: "", iteraciones: 0 };
    },
    origin: "entry",
    enviar: enviado,
  });
  assert.equal(res.ok, true);
  assert.equal(res.ok && res.ptabDispatch, "paused");
  assert.equal(llamado, false);
  assert.equal((await cierres(db, ACCION_REVISION_TERMINADA)).length, 0);
});

test("2.1: si el modelo no cierra, queda una revisión fallida y ninguna terminada", async (t) => {
  const db = await obraTemporal(t);
  const res = await revisarPreventivamente({
    db,
    modelo,
    actor: carla,
    runner: async () => ({ textoFinal: "", iteraciones: 8, agotado: true }),
    origin: "entry",
    enviar: enviado,
  });
  assert.equal(res.ok, false);
  assert.equal((await cierres(db, ACCION_REVISION_TERMINADA)).length, 0);
  assert.equal((await cierres(db, ACCION_REVISION_FALLIDA)).length, 1);
  const informe = await construirInforme({ db, workId: WORK_ID, viewer: carla, partidas });
  assert.equal(informe?.agentState, "incompleta");
});

test("2.1: repetir la revisión no duplica consultas y registra una nueva revisión terminada", async (t) => {
  const db = await obraTemporal(t);
  for (const origin of ["daily", "manual"] as const) {
    const res = await revisarPreventivamente({ db, modelo, actor: carla, runner: avisarYConsultar, origin, enviar: enviado });
    assert.equal(res.ok, true);
  }
  const consultas = await db.auditEventRecord.count({ where: { workId: WORK_ID, action: "consultar_proveedor" } });
  assert.equal(consultas, 1);
  const terminadas = await cierres(db, ACCION_REVISION_TERMINADA);
  assert.equal(terminadas.length, 2);
  assert.equal(new Set(terminadas.map((e) => e.eventId)).size, 2);
});

test("3.1: informe del caso cero antes y después de revisar, y reconstrucción idéntica", async (t) => {
  const db = await obraTemporal(t);
  const antes = await construirInforme({ db, workId: WORK_ID, viewer: carla, partidas });
  assert.equal(antes?.status, "falta_revisar");
  assert.equal(antes?.reviewedAt, null);

  await revisarPreventivamente({ db, modelo, actor: carla, runner: avisarYConsultar, origin: "entry", enviar: enviado });
  const informe = await construirInforme({ db, workId: WORK_ID, viewer: carla, partidas });
  assert.ok(informe);
  assert.equal(informe.status, "listo");
  assert.equal(informe.origin, "entry");
  assert.equal(informe.agentState, "esperando_otros");
  assert.equal(informe.decision, null);
  assert.deepEqual(informe.waiting.map((w) => w.kind), ["proveedor"]);
  assert.deepEqual(informe.toolsUsed, ["compras", "bodega", "proveedores", "avisos"]);
  assert.equal(informe.toolsUsed.includes("cuadrillas"), false);
  const consulta = informe.done.find((d) => d.kind === "consulta");
  assert.equal(consulta?.delivery, "enviado");
  // Cada hecho tiene su evento y no hay hechos repetidos.
  assert.equal(new Set(informe.done.map((d) => d.id)).size, informe.done.length);
  assert.equal(new Set(informe.done.map((d) => `${d.text}|${d.detail}`)).size, informe.done.length);
  assert.equal(informe.shortageCount, 2);
  assert.equal(informe.atRiskCount, 1);
  for (const texto of [informe.say, informe.detail, ...informe.done.map((d) => `${d.text} ${d.detail ?? ""}`)]) {
    assert.doesNotMatch(texto, /OC-\d|Rosa|_/);
  }

  // Reconstrucción: los mismos registros dan el mismo informe.
  assert.deepEqual(await construirInforme({ db, workId: WORK_ID, viewer: carla, partidas }), informe);
});

test("3.1: un envío fallido al proveedor no se da por enviado", async (t) => {
  const db = await obraTemporal(t);
  await revisarPreventivamente({ db, modelo, actor: carla, runner: avisarYConsultar, origin: "entry", enviar: fallido });
  const informe = await construirInforme({ db, workId: WORK_ID, viewer: carla, partidas });
  const consulta = informe?.done.find((d) => d.kind === "consulta");
  assert.equal(consulta?.delivery, "fallido");
  assert.match(consulta?.detail ?? "", /no le llegó/);
});

test("3.1: la propuesta vigente solo se puede decidir como terreno; para Ana espera al jefe de terreno", async (t) => {
  const db = await obraTemporal(t);
  const res = await ejecutarAgenteConHerramientas({
    db,
    modelo,
    actor: carla,
    mode: "review",
    promptUsuario: "Revisa P-TAB.",
    runner: async ({ herramientas }) => {
      await herramientas.contactar_proveedores.execute!({ lineId: "OC-1043-L1" }, opts);
      await herramientas.interpretar_respuesta_proveedor.execute!(
        { lineId: "OC-1043-L1", rawMessage: "Mando 70 el miércoles 23 y 50 el martes 29.", messageId: "MSG-1" },
        opts,
      );
      await herramientas.evaluar_cuadrillas.execute!({ lineId: "OC-1043-L1" }, opts);
      await herramientas.redistribuir_carga.execute!({ workItemId: "P-TAB" }, opts);
      return { textoFinal: "Propuse otro frente.", iteraciones: 4 };
    },
  });
  assert.equal(res.ok, true);

  const paraCarla = await construirInforme({ db, workId: WORK_ID, viewer: carla, partidas });
  assert.ok(paraCarla?.decision);
  assert.equal(paraCarla.decision.canAct, true);
  assert.equal(paraCarla.agentState, "espera_decision");
  // Sin revisión de por medio, las herramientas usadas igual se ven: la propuesta encendió Cuadrillas.
  assert.deepEqual(paraCarla.toolsUsed, ["proveedores", "cuadrillas"]);
  assert.ok(paraCarla.decision.toFront);
  assert.ok(paraCarla.decision.blocks.length > 0);

  const paraAna = await construirInforme({ db, workId: WORK_ID, viewer: ana, partidas });
  assert.equal(paraAna?.decision?.canAct, false);
  assert.equal(paraAna?.agentState, "esperando_otros");
  assert.ok(paraAna?.waiting.some((w) => w.kind === "terreno"));

  await db.work.update({ where: { workId: WORK_ID }, data: { agentPaused: true } });
  const enPausa = await construirInforme({ db, workId: WORK_ID, viewer: carla, partidas });
  assert.equal(enPausa?.status, "pausado");
  assert.equal(enPausa?.agentState, "pausado");
  assert.equal(enPausa?.decision?.canAct, false);
});

test("3.1: la huella de partidas cambia con el faltante y no con el orden", () => {
  const base = huellaPartidas(partidas);
  assert.equal(huellaPartidas([...partidas].reverse()), base);
  const otra = partidas.map((p) => (p.workItemId === "P-TAB" ? { ...p, shortage: "50 planchas" } : p));
  assert.notEqual(huellaPartidas(otra), base);
});

test("3.1: tras confirmarse un plan nuevo, el informe lo dice y sigue pidiendo revisar la versión nueva", async (t) => {
  const db = await obraTemporal(t);
  await revisarPreventivamente({ db, modelo, actor: carla, runner: avisarYConsultar, enviar: enviado, origin: "entry" });
  const antes = await construirInforme({ db, workId: WORK_ID, viewer: carla, partidas });
  assert.equal(antes?.status, "listo");

  // Como al aplicar la propuesta con las dos conformidades: sube la versión del plan y la revisión de la obra.
  await db.work.update({ where: { workId: WORK_ID }, data: { planVersion: { increment: 1 }, revision: { increment: 1 } } });
  const despues = await construirInforme({ db, workId: WORK_ID, viewer: carla, partidas });
  assert.equal(despues?.status, "falta_revisar");
  assert.equal(despues?.say, "Plan actualizado a la versión 2.");
  assert.match(despues?.detail ?? "", /^Lo confirmaron terreno y el subcontratista\./);
});
