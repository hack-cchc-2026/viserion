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
export { crearModelo, type ModeloLenguaje } from "./extraer.ts";
export { parsePaintNotice } from "./parse-paint-notice.ts";
export { construirConversacion, AUTOR_AGENTE, type Conversacion, type EntradaConversacion } from "./orquestador/conversacion.ts";
export { sumarMinutos } from "./orquestador/reloj.ts";
export { revisarObra, type ActorRevision, type ResultadoRevision } from "./orquestador/revisar.ts";
export {
  ACCION_REVISION_FALLIDA,
  ACCION_REVISION_TERMINADA,
  revisarPreventivamente,
  type OrigenRevision,
  type ResultadoRevisionPreventiva,
} from "./orquestador/revision-preventiva.ts";
// present-site-manager-briefing: pasos visibles de la revisión e informe de la obra.
export {
  GRUPOS_HERRAMIENTAS,
  grupoDelPaso,
  ordenarGrupos,
  textoDelPaso,
  type FaseRevision,
  type GrupoHerramienta,
  type PasoRevision,
} from "./orquestador/pasos-revision.ts";
export {
  construirInforme,
  huellaPartidas,
  type DecisionInforme,
  type EsperaInforme,
  type EstadoAgente,
  type EstadoInforme,
  type HechoInforme,
  type InformeObra,
  type PartidaInforme,
} from "./orquestador/informe.ts";
export { procesarAnalisisPreventivoDiario } from "./orquestador/analisis-diario.ts";
export { buildAuditLog, type AuditLogResult, type AuditLogView } from "./orquestador/audit-log.ts";
export { controlAgent, type AgentControlAction, type AgentControlResult } from "./orquestador/agent-control.ts";
export { buildInbox, type Inbox, type InboxNotification } from "./orquestador/inbox.ts";
export { decideProposal, type ProposalDecisionInput, type ProposalDecisionResult } from "./orquestador/proposal-decision.ts";
export { CASE_ZERO_WORK_ITEM_ID } from "./orquestador/case-zero.ts";
export { evaluateWorksite } from "./orquestador/supply.ts";
export { synchronizeWorksite, projectReviewSync, type SynchronizedWorksite } from "./orquestador/sincronizar.ts";
export { plural } from "./orquestador/text.ts";
export {
  ETIQUETAS_HERRAMIENTAS,
  NOMBRES_HERRAMIENTAS,
  actorServicioAnalisisDiario,
  crearContextoAgente,
  registrarTrazaTool,
  type CategoriaAuditoria,
  type ConformidadSubcontratistaVerificada,
  type ContextoEjecucionAgente,
  type EstadisticasEjecucionAgente,
  type ModoEjecucionAgente,
  type NombreHerramienta,
  type RegistroInvocacionTool,
} from "./tools/contexto.ts";
export { partidaEnFoco, partidaPendiente, siguienteInstante } from "./tools/foco.ts";
export { ESQUEMAS_HERRAMIENTAS } from "./tools/schemas.ts";
export { crearHerramientasAgente } from "./tools/catalogo.ts";
export {
  MAX_ITERACIONES_AGENTE,
  SISTEMA_AGENTE,
  ejecutarAgenteConHerramientas,
  limpiarTextoPlano,
  transmitirAgenteConHerramientas,
  type CierreTransmision,
  type CorredorHerramientas,
  type ResultadoTransmisionAgente,
  type OpcionesEjecutorAgente,
  type ResultadoEjecutorAgente,
} from "./tools/ejecutor.ts";
export {
  KAPSO_API_BASE,
  configuracionKapso,
  enviarWhatsApp,
  leerMensajeEntrante,
  normalizarNumero,
  numeroDeProveedor,
  proveedorPorNumero,
  verificarFirmaKapso,
  type ConfiguracionKapso,
  type MensajeEntrante,
  type ResultadoEnvio,
} from "./canales/kapso.ts";
export {
  canalProveedorDesdeEntorno,
  entregarConsulta,
  enviarPorWhatsApp,
  respuestasGuionadasDesdeEntorno,
  type CanalProveedor,
  type EnviarAProveedor,
} from "./canales/proveedor.ts";
export { evaluarYProponer } from "./orquestador/revisar.ts";
export {
  obraDelProveedor,
  procesarRespuestaProveedor,
  type EstadoRespuestaProveedor,
  type ResultadoRespuestaProveedor,
} from "./orquestador/respuesta-proveedor.ts";
export { atenderWebhookKapso, EVENTO_MENSAJE_RECIBIDO, type MensajeDeProveedor, type RespuestaWebhook } from "./canales/webhook-kapso.ts";
