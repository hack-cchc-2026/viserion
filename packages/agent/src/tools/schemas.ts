// Esquemas Zod v4 para las 6 herramientas acotadas del agente (add-bounded-agent-tools).
// Ningún esquema acepta `role`, `actorId` ni `workId`: la identidad siempre la inyecta el servidor.
// `.strict()` rechaza cualquier campo adicional que un mensaje externo intente inyectar.
import { z } from "zod";

export const contactarProveedoresSchema = z
  .object({
    lineId: z.string().trim().min(1).describe("Identificador de la línea de orden de compra, por ejemplo OC-1043-L1."),
  })
  .strict();

export const interpretarRespuestaProveedorSchema = z
  .object({
    lineId: z.string().trim().min(1).describe("Identificador de la línea de OC consultada."),
    rawMessage: z.string().trim().min(1).describe("Texto literal enviado por el proveedor, sin editar."),
    messageId: z.string().trim().min(1).describe("Identificador único del mensaje de origen para deduplicación."),
    receivedAt: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("Instante ISO con zona horaria en que se recibió la respuesta; opcional."),
  })
  .strict();

export const evaluarCuadrillasSchema = z
  .object({
    lineId: z.string().trim().min(1).describe("Identificador de la línea de OC sobre la que se calcula cobertura por bloque."),
  })
  .strict();

export const redistribuirCargaSchema = z
  .object({
    workItemId: z.string().trim().min(1).describe("Identificador de la partida afectada, por ejemplo P-TAB."),
    blockedFrontId: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("Frente informado como bloqueado por terreno (paso 5, ej. F-P4) para invalidar la propuesta previa y recalcular."),
    correctionReason: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("Motivo informado por terreno al corregir un frente bloqueado."),
    proposalId: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("Identificador de la propuesta vigente a corregir si aplica."),
  })
  .strict();

export const confirmarPropuestaSchema = z
  .object({
    proposalId: z.string().trim().min(1).describe("Identificador de la propuesta vigente."),
    action: z
      .enum(["aprobar_terreno", "confirmar_subcontratista", "rechazar_terreno"])
      .describe("Acción de decisión humana solicitada sobre la propuesta."),
    selectedFrontId: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("Frente elegido explícitamente por terreno cuando corresponde."),
    reason: z.string().trim().min(1).describe("Motivo registrado de la decisión."),
  })
  .strict();

export const notificarUsuariosSchema = z
  .object({
    kind: z
      .enum(["despacho_sin_confirmar", "solicitud_conformidad", "plan_actualizado"])
      .describe("Tipo de aviso interno autorizado según la matriz de responsabilidades."),
    workItemId: z.string().trim().min(1).describe("Partida nombrada en el aviso (RN1)."),
    proposalId: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("Propuesta asociada cuando el aviso refiere a solicitud de conformidad o plan actualizado."),
  })
  .strict();

export const ESQUEMAS_HERRAMIENTAS = {
  contactar_proveedores: contactarProveedoresSchema,
  interpretar_respuesta_proveedor: interpretarRespuestaProveedorSchema,
  evaluar_cuadrillas: evaluarCuadrillasSchema,
  redistribuir_carga: redistribuirCargaSchema,
  confirmar_propuesta: confirmarPropuestaSchema,
  notificar_usuarios: notificarUsuariosSchema,
} as const;

export type InputContactarProveedores = z.infer<typeof contactarProveedoresSchema>;
export type InputInterpretarRespuesta = z.infer<typeof interpretarRespuestaProveedorSchema>;
export type InputEvaluarCuadrillas = z.infer<typeof evaluarCuadrillasSchema>;
export type InputRedistribuirCarga = z.infer<typeof redistribuirCargaSchema>;
export type InputConfirmarPropuesta = z.infer<typeof confirmarPropuestaSchema>;
export type InputNotificarUsuarios = z.infer<typeof notificarUsuariosSchema>;
