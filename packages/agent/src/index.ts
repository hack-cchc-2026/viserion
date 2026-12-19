// Intérprete de compromisos del proveedor (S3). El modelo extrae; validarCompromiso decide.
export * from "./compromiso.ts";
export { validarCompromiso } from "./validar.ts";
export {
  ErrorModelo,
  MODELO_POR_DEFECTO,
  extraerTramos,
  interpretarRespuesta,
  modeloConfigurado,
  type CausaErrorModelo,
  type OpcionesExtraccion,
} from "./extraer.ts";
