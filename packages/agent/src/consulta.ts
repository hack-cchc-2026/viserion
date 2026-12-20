// Consulta anticipada al proveedor (S3, tarea 2.1 de coordinate-material-shortage; plan 2.3, HU-5).
// Requisito «Consulta anticipada» de supply-confirmation. Reglas: RN9 (una consulta por línea y
// revisión), RN11 (sin responsable conocido se pregunta adentro), RN18 (en pausa no se envía) y RN1.
// Función pura: decide qué hacer. Guardar la clave y entregar el mensaje es del orquestador.
import type {
  AuditEvent,
  PurchaseOrderLine,
  WorkAssignment,
  WorksiteSnapshot,
} from "@reagenda/db/contracts";

// [R] Mensaje para la bandeja del chat interno. El formato común lo define la tarea 1.4.
export type MensajeInterno = {
  toActorId: string;
  texto: string;
};

export type DatosConsulta = {
  clave: string;
  workId: string;
  workItemId: string;
  revision: number;
  orderId: string | null;
  lineId: string;
  materialId: string;
  materialName: string;
  quantity: number;
  unit: string;
  // Primer bloque que usa el material de la línea.
  requiredDate: string;
  requiredTime: string;
  supplierId: string;
};

export type DecisionConsulta =
  | { accion: "enviar"; consulta: DatosConsulta; mensaje: MensajeInterno; evento: AuditEvent }
  | { accion: "aclarar_interno"; clave: string; motivo: string; mensaje: MensajeInterno; evento: AuditEvent }
  | { accion: "omitir"; clave: string; motivo: "duplicada" | "sin_saldo_pendiente" | "compromiso_confirmado" }
  | { accion: "bloqueada"; clave: string; motivo: "agente_en_pausa"; evento: AuditEvent };

export type EntradaConsulta = {
  obra: WorksiteSnapshot;
  lineId: string;
  // Claves de consultas ya registradas (las guarda el orquestador en la base).
  clavesEnviadas: ReadonlySet<string>;
  // Si ya hay un compromiso confirmado para esta línea y revisión, no se vuelve a preguntar.
  compromisoConfirmado: boolean;
};

export class ErrorConsulta extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorConsulta";
  }
}

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function fechaLegible(fecha: string): string {
  const [a, m, d] = fecha.split("-").map(Number);
  return `${DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()]} ${d} de ${MESES[m - 1]}`;
}

export function idEventoConsulta(clave: string): string {
  return `EVT-${clave}`;
}

export function claveConsulta(workId: string, lineId: string, revision: number): string {
  return `consulta:${workId}:${lineId}:r${revision}`;
}

// «jueves 17 y viernes 18»: días del plan que usan el material de la línea.
function diasDeUso(obra: WorksiteSnapshot, linea: PurchaseOrderLine): string {
  const requerimientos = new Set(linea.allocations.map((a) => a.requirementId));
  const dias = [...new Set(obra.plan.filter((p) => requerimientos.has(p.requirementId)).map((p) => p.date))].sort();
  const textos = dias.map((d) => fechaLegible(d).replace(/ de \S+$/, ""));
  return textos.length > 1 ? `${textos.slice(0, -1).join(", ")} y ${textos.at(-1)}` : (textos[0] ?? "");
}

function primerBloque(obra: WorksiteSnapshot, linea: PurchaseOrderLine): WorkAssignment | undefined {
  const requerimientos = new Set(linea.allocations.map((a) => a.requirementId));
  return obra.plan
    .filter((p) => requerimientos.has(p.requirementId))
    .sort((x, y) => `${x.date} ${x.startTime}`.localeCompare(`${y.date} ${y.startTime}`))[0];
}

function evento(
  obra: WorksiteSnapshot,
  workItemId: string,
  clave: string,
  action: string,
  summary: string,
  reason: string | null,
): AuditEvent {
  return {
    // La consulta o aclaración usa el id de la clave: la base rechaza un segundo registro (RN9).
    // El bloqueo lleva sufijo propio para no ocupar ese id mientras el agente está en pausa.
    eventId: action === "consulta_bloqueada" ? `${idEventoConsulta(clave)}:bloqueada:${obra.simulatedNow}` : idEventoConsulta(clave),
    workId: obra.workId,
    workItemId,
    proposalId: null,
    revision: obra.revision,
    category: "consulta",
    actorId: "agente",
    role: "agent",
    action,
    summary,
    reason,
    occurredAt: obra.simulatedNow,
    evidence: {
      workId: obra.workId,
      revision: obra.revision,
      source: "agente_s3",
      sourceRecordId: clave,
      observedAt: obra.simulatedNow,
      receivedAt: obra.simulatedNow,
      reportedBy: "agente",
      verificationStatus: "verificado",
      validUntil: null,
    },
    resultingPlanVersion: obra.planVersion,
  };
}

export function prepararConsulta({ obra, lineId, clavesEnviadas, compromisoConfirmado }: EntradaConsulta): DecisionConsulta {
  const linea = obra.purchaseOrderLines.find((l) => l.lineId === lineId && l.workId === obra.workId);
  if (!linea) throw new ErrorConsulta(`La línea ${lineId} no existe en la obra ${obra.workId}.`);

  const requerimiento = obra.requirements.find((r) => linea.allocations.some((a) => a.requirementId === r.requirementId));
  if (!requerimiento) throw new ErrorConsulta(`La línea ${lineId} no está asignada a ningún requerimiento.`);

  const clave = claveConsulta(obra.workId, lineId, obra.revision);
  const pendiente = linea.ordered - linea.received;

  if (pendiente <= 0) return { accion: "omitir", clave, motivo: "sin_saldo_pendiente" };
  if (compromisoConfirmado) return { accion: "omitir", clave, motivo: "compromiso_confirmado" };
  if (clavesEnviadas.has(clave)) return { accion: "omitir", clave, motivo: "duplicada" };

  const workItemId = requerimiento.workItemId;
  if (obra.control.agentPaused) {
    return {
      accion: "bloqueada",
      clave,
      motivo: "agente_en_pausa",
      evento: evento(obra, workItemId, clave, "consulta_bloqueada", `No se consultó al proveedor por la ${lineId.replace(/-L\d+$/, "")}: el agente está en pausa.`, "agente_en_pausa"),
    };
  }

  const proveedor = obra.actors.find((a) => a.actorId === linea.supplierId && a.role === "supplier");
  if (!proveedor) {
    // RN11: sin responsable conocido se pregunta adentro, sin contactar a terceros.
    // [R] Se pregunta a quien responde por el plazo de la línea.
    const responsable = obra.actors.find((a) => a.actorId === linea.deadlineOwnerId);
    if (!responsable) throw new ErrorConsulta(`La línea ${lineId} no tiene responsable de plazo en el directorio.`);
    const motivo = linea.supplierId
      ? `El proveedor ${linea.supplierId} no está en el directorio de la obra.`
      : "La línea no tiene proveedor identificado.";
    // El resumen del evento es la pregunta tal como la ve terreno en el chat reconstruido.
    const texto = `${responsable.personaName}, para la ${linea.orderId ?? "compra"} (línea ${lineId}) de ${requerimiento.materialName.toLowerCase()} no sabemos a quién consultar el despacho. ${motivo} ¿Quién es el responsable?`;
    return {
      accion: "aclarar_interno",
      clave,
      motivo,
      mensaje: { toActorId: responsable.actorId, texto },
      evento: evento(obra, workItemId, clave, "solicitar_aclaracion_interna", texto, motivo),
    };
  }

  const bloque = primerBloque(obra, linea);
  if (!bloque) throw new ErrorConsulta(`Ninguna asignación del plan usa el material de la línea ${lineId}.`);

  const consulta: DatosConsulta = {
    clave,
    workId: obra.workId,
    workItemId,
    revision: obra.revision,
    orderId: linea.orderId,
    lineId,
    materialId: linea.materialId,
    materialName: requerimiento.materialName,
    quantity: pendiente,
    unit: linea.unit,
    requiredDate: bloque.date,
    requiredTime: bloque.startTime,
    supplierId: proveedor.actorId,
  };
  const unidad = pendiente === 1 ? linea.unit : `${linea.unit}s`;
  const nombre = requerimiento.materialName.toLowerCase();
  // «Planchas de yeso-cartón» ya nombra la unidad: se evita «120 planchas de planchas...».
  const cantidadYMaterial = nombre.startsWith(linea.unit) ? `${pendiente} ${nombre}` : `${pendiente} ${unidad} de ${nombre}`;
  const texto =
    `Hola ${proveedor.personaName}, de la ${linea.orderId ?? "compra"} (línea ${lineId}) necesitamos confirmar el despacho de ` +
    `${cantidadYMaterial}. ` +
    `Las primeras se usan el ${fechaLegible(bloque.date)} a las ${bloque.startTime}. ` +
    `¿Nos puede indicar cuántas llegan, qué día y a qué hora?`;

  return {
    accion: "enviar",
    consulta,
    mensaje: { toActorId: proveedor.actorId, texto },
    evento: evento(
      obra,
      workItemId,
      clave,
      "consultar_proveedor",
      // El resumen es la consulta tal como la ve terreno. El aviso de despacho sin confirmar
      // es de S1 (InternalNotice) y el chat lo muestra antes; aquí no se repite.
      `Le pregunto a ${proveedor.personaName} por la ${linea.orderId ?? `línea ${lineId}`}: ` +
        `${pendiente} ${unidad} de ${workItemId} para el ${diasDeUso(obra, linea)}.`,
      null,
    ),
  };
}
