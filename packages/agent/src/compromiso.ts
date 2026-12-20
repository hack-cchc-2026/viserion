// Esquemas del intérprete de respuestas del proveedor (S3, tarea 2.1 de coordinate-material-shortage).
// La salida sigue el contrato v1.1 de S0: DeliveryCommitment en @reagenda/db/contracts.
// Si ese contrato cambia, `satisfies` hace fallar el typecheck de este paquete.
import { z } from "zod";
import type { CommitmentTranche, DeliveryCommitment, Evidence } from "@reagenda/db/contracts";

const fechaIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha ISO YYYY-MM-DD");
const horaLocal = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora local HH:mm");
const instante = z.iso.datetime({ offset: true });

// Lo que devuelve el modelo de lenguaje. Es un dato: nunca autoriza nada por sí mismo.
export const ExtraccionModelo = z.object({
  category: z.enum(["entrega", "negativa", "informativo", "aclaracion"]).default("entrega"),
  references: z.object({ orderId: z.string().nullable(), lineId: z.string().nullable(), materialId: z.string().nullable() }).default({ orderId: null, lineId: null, materialId: null }),
  fragments: z.array(z.string()).default([]),
  tramos: z.array(
    z.object({
      quantity: z.number().nullable(),
      unit: z.string().nullable(),
      date: fechaIso.nullable(),
      time: horaLocal.nullable(),
      // El modelo marca si el remitente duda. El código lo comprueba igual.
      tentative: z.boolean(),
    }),
  ),
  // Peticiones del texto que no son datos de suministro (aprobar, cambiar el plan...).
  instruccionesAjenas: z.array(z.string()),
});
export type ExtraccionModelo = z.infer<typeof ExtraccionModelo>;

// Datos de la línea consultada. Los entrega el orquestador desde la revisión vigente de S0.
export const ContextoLinea = z.object({
  workId: z.string().min(1),
  revision: z.number().int().positive(),
  lineId: z.string().min(1),
  materialId: z.string().min(1),
  supplierId: z.string().min(1),
  unit: z.string().min(1),
  // Saldo abierto: lo comprado menos lo recibido. No es el stock de bodega.
  openBalance: z.number().nonnegative(),
  orderId: z.string().nullable().optional(),
  // Fecha del reloj simulado de la obra (America/Santiago).
  today: fechaIso,
});
export type ContextoLinea = z.infer<typeof ContextoLinea>;

// Mensaje del proveedor tal como llega del chat interno.
export const MensajeProveedor = z.object({
  eventId: z.string().min(1),
  // Identificador del mensaje en el chat: queda como evidence.sourceRecordId.
  messageId: z.string().min(1),
  original: z.string().min(1),
  receivedAt: instante,
});
export type MensajeProveedor = z.infer<typeof MensajeProveedor>;

// Espejo de los esquemas de S0 (hoy en packages/app-web/src/lib/contracts/v1.1.schemas.ts).
export const Tramo = z.object({
  quantity: z.number().positive(),
  unit: z.string().min(1),
  date: fechaIso,
  // null = hora desconocida, no «00:00» (RN7). RN21: sin hora cuenta desde la jornada siguiente.
  time: horaLocal.nullable(),
}) satisfies z.ZodType<CommitmentTranche>;
export type Tramo = z.infer<typeof Tramo>;

const Evidencia = z.object({
  workId: z.string().min(1),
  revision: z.number().int().positive(),
  source: z.string().min(1),
  sourceRecordId: z.string().min(1),
  observedAt: instante,
  receivedAt: instante,
  reportedBy: z.string().min(1),
  verificationStatus: z.enum(["verificado", "pendiente", "conflicto"]),
  validUntil: instante.nullable().optional(),
}) satisfies z.ZodType<Evidence>;

// Contrato S3 → S1. Un compromiso «por_aclarar» no trae tramos: no cambia lo confirmado (RN10).
export const Compromiso = z.object({
  contractVersion: z.literal("1.1"),
  eventId: z.string().min(1),
  workId: z.string().min(1),
  revision: z.number().int().positive(),
  lineId: z.string().min(1),
  materialId: z.string().min(1),
  supplierId: z.string().min(1),
  original: z.string().min(1),
  tranches: z.array(Tramo),
  status: z.enum(["confirmado", "por_aclarar"]),
  clarificationReason: z.string().nullable().optional(),
  evidence: Evidencia,
}) satisfies z.ZodType<DeliveryCommitment>;
export type Compromiso = z.infer<typeof Compromiso>;

export const CodigoMotivo = z.enum([
  "extraccion_invalida",
  "fragmento_no_en_mensaje",
  "referencia_no_en_mensaje",
  "referencia_incompatible",
  "tramos_en_categoria_no_entrega",
  "sin_tramos",
  "tentativo",
  "cantidad_invalida",
  "cantidad_no_en_mensaje",
  "unidad_incompatible",
  "fecha_faltante",
  "fecha_no_en_mensaje",
  "fecha_inconsistente",
  "fecha_pasada",
  "hora_no_en_mensaje",
  "excede_saldo",
]);
export type CodigoMotivo = z.infer<typeof CodigoMotivo>;
export type Motivo = { codigo: CodigoMotivo; detalle: string };

// Lo que devuelve el intérprete. Solo `compromiso` viaja a S1. `motivos` e `instruccionesIgnoradas`
// son para el registro de S5 y la bandeja: no amplían el contrato.
export type ResultadoInterpretacion = {
  compromiso: Compromiso;
  category: "entrega" | "negativa" | "informativo" | "aclaracion";
  references: ExtraccionModelo["references"];
  fragments: string[];
  motivos: Motivo[];
  instruccionesIgnoradas: string[];
};
