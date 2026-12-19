// Pruebas de persistencia con una base simulada que imita la unicidad de Prisma (código P2002).
// La prueba contra SQLite real queda en el ensayo manual descrito en el diseño.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { WorksiteSnapshot } from "@reagenda/db/contracts";
import type { Compromiso } from "./compromiso.ts";
import { prepararConsulta } from "./consulta.ts";
import { clavesConsultadas, guardarCompromiso, hayCompromisoConfirmado, registrarDecision, type BaseAgente } from "./persistencia.ts";
import obraCargada from "../../db/src/contracts/mocks/caso-cero-ptab/01-obra-cargada.json" with { type: "json" };
import respuestaInterpretada from "../../db/src/contracts/mocks/caso-cero-ptab/03-respuesta-interpretada.json" with { type: "json" };

type Fila = Record<string, unknown>;

function tabla(clave: string) {
  const filas = new Map<string, Fila>();
  const coincide = (f: Fila, where: Fila) =>
    Object.entries(where).every(([k, v]) =>
      typeof v === "object" && v !== null && "in" in v ? (v.in as unknown[]).includes(f[k]) : f[k] === v,
    );
  return {
    filas,
    async create({ data }: { data: Fila }) {
      const id = data[clave] as string;
      if (filas.has(id)) throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
      filas.set(id, data);
      return data;
    },
    async findMany({ where }: { where: Fila }) {
      return [...filas.values()].filter((f) => coincide(f, where));
    },
    async count({ where }: { where: Fila }) {
      return [...filas.values()].filter((f) => coincide(f, where)).length;
    },
  };
}

function baseSimulada() {
  const auditEventRecord = tabla("eventId");
  const deliveryCommitmentRecord = tabla("eventId");
  return { db: { auditEventRecord, deliveryCommitmentRecord } as unknown as BaseAgente, auditEventRecord, deliveryCommitmentRecord };
}

const obra = obraCargada as WorksiteSnapshot;
const compromiso = respuestaInterpretada as Compromiso;

async function ciclo(db: BaseAgente, o: WorksiteSnapshot = obra) {
  const decision = prepararConsulta({
    obra: o,
    lineId: "OC-1043-L1",
    clavesEnviadas: await clavesConsultadas(db, o.workId),
    compromisoConfirmado: await hayCompromisoConfirmado(db, o.workId, "OC-1043-L1", o.revision),
  });
  return { decision, registro: await registrarDecision(db, decision) };
}

test("revisión repetida con base: la segunda revisión no genera otra consulta (RN9)", async () => {
  const { db, auditEventRecord } = baseSimulada();
  const primera = await ciclo(db);
  assert.equal(primera.decision.accion, "enviar");
  assert.equal(primera.registro, "registrada");
  const segunda = await ciclo(db);
  assert.equal(segunda.decision.accion, "omitir");
  assert.equal(segunda.registro, "sin_registro");
  assert.equal(auditEventRecord.filas.size, 1);
});

test("dos procesos que deciden a la vez: solo uno queda registrado y puede enviar", async () => {
  const { db } = baseSimulada();
  const d = prepararConsulta({ obra, lineId: "OC-1043-L1", clavesEnviadas: new Set(), compromisoConfirmado: false });
  assert.deepEqual(await Promise.all([registrarDecision(db, d), registrarDecision(db, d)]).then((r) => r.sort()), ["duplicada", "registrada"]);
});

test("el evento guardado conserva la evidencia y la categoría «consulta»", async () => {
  const { db, auditEventRecord } = baseSimulada();
  await ciclo(db);
  const [fila] = [...auditEventRecord.filas.values()];
  assert.equal(fila.category, "consulta");
  assert.equal(fila.action, "consultar_proveedor");
  assert.equal(JSON.parse(fila.evidenceJson as string).sourceRecordId, "consulta:OBRA-CASO-CERO:OC-1043-L1:r1");
});

test("un bloqueo por pausa no impide consultar al reanudar (RN18)", async () => {
  const { db, auditEventRecord } = baseSimulada();
  const pausada = structuredClone(obra);
  pausada.control.agentPaused = true;
  const bloqueo = await ciclo(db, pausada);
  assert.equal(bloqueo.decision.accion, "bloqueada");
  assert.equal(bloqueo.registro, "registrada");
  const reanudada = await ciclo(db);
  assert.equal(reanudada.decision.accion, "enviar");
  assert.equal(reanudada.registro, "registrada");
  assert.equal(auditEventRecord.filas.size, 2);
});

test("el compromiso confirmado se guarda una vez y detiene nuevas consultas", async () => {
  const { db, deliveryCommitmentRecord } = baseSimulada();
  const otraRevision = { ...compromiso, revision: obra.revision };
  assert.equal(await guardarCompromiso(db, otraRevision), "registrada");
  assert.equal(await guardarCompromiso(db, otraRevision), "duplicada");
  assert.equal(deliveryCommitmentRecord.filas.size, 1);
  const fila = deliveryCommitmentRecord.filas.get(compromiso.eventId)!;
  assert.deepEqual(JSON.parse(fila.tranchesJson as string), compromiso.tranches);
  const { decision } = await ciclo(db);
  assert.equal(decision.accion === "omitir" && decision.motivo, "compromiso_confirmado");
});

test("un compromiso por aclarar no detiene la consulta", async () => {
  const { db } = baseSimulada();
  await guardarCompromiso(db, { ...compromiso, revision: obra.revision, status: "por_aclarar", tranches: [], clarificationReason: "Duda" });
  assert.equal(await hayCompromisoConfirmado(db, obra.workId, "OC-1043-L1", obra.revision), false);
});

test("otros errores de la base no se esconden como duplicados", async () => {
  const { db } = baseSimulada();
  const rota = { ...db, auditEventRecord: { create: async () => { throw new Error("disco lleno"); } } } as unknown as BaseAgente;
  const d = prepararConsulta({ obra, lineId: "OC-1043-L1", clavesEnviadas: new Set(), compromisoConfirmado: false });
  await assert.rejects(registrarDecision(rota, d), /disco lleno/);
});
