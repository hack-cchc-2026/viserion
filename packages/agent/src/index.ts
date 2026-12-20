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
export {
  ErrorConsulta,
  claveConsulta,
  idEventoConsulta,
  prepararConsulta,
  type DatosConsulta,
  type DecisionConsulta,
  type EntradaConsulta,
  type MensajeInterno,
} from "./consulta.ts";
export {
  clavesConsultadas,
  compromisosDeLinea,
  guardarCompromiso,
  hayCompromisoConfirmado,
  registrarDecision,
  type BaseAgente,
  type ResultadoRegistro,
} from "./persistencia.ts";
export { compromisoVigente, decidirLlegada, esMismoMensaje, type Llegada } from "./vigencia.ts";
export { ErrorEntregas, entregasDelCompromiso, type Entrega } from "./entregas.ts";
export { crearClienteModelo } from "./extraer.ts";
export { construirConversacion, AUTOR_AGENTE, type Conversacion, type EntradaConversacion } from "./orquestador/conversacion.ts";
export { sumarMinutos } from "./orquestador/reloj.ts";
export { revisarObra, type ActorRevision, type ResultadoRevision } from "./orquestador/revisar.ts";
