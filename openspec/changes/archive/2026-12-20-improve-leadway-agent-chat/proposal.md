# Proposal

## Why

El chat de Leadway necesita responder con órdenes de compra reales y aprovechar mejor las respuestas informales de proveedores. Cuando un despacho, una cuadrilla o un frente falla, también necesita comparar opciones que conserven trabajo útil y dar continuidad a la búsqueda con terreno.

## What Changes

- Agregar `listar_ordenes_compra` al catálogo cerrado. Administración y terreno podrán consultar desde el chat las OC propias registradas de su obra, con filtros por número de OC, proveedor, material o estado. La respuesta indicará cantidades y unidad por línea.
- Incorporar `revisar_partidas` al catálogo para consultar `POST /api/reviews` en modo de solo lectura. El agente verificará la revisión vigente y las restricciones de la obra en el ciclo diario existente y antes de planificar con datos nuevos o desfasados. Activar una revisión completa desde la herramienta queda para un cambio posterior.
- Perfeccionar la herramienta existente `interpretar_respuesta_proveedor` para que agote el contexto verificable ante respuestas breves, mal escritas o sin referencia exacta. Distinguir confirmaciones, respuestas tentativas o incompletas, negativas explícitas y mensajes informativos. Si después de interpretar y contrastar queda una duda, mostrar el mensaje tal cual a quien pidió contactar al proveedor, indicar qué falta aclarar y conservar el original aunque todavía se desconozca el destinatario interno.
- Persistir cada intento de contacto autorizado que Leadway inicia por WhatsApp, incluidas consultas, confirmaciones y pedidos de aclaración. Guardar también quién solicitó el contacto. El agente consultará ese historial por destinatario y asunto para saber qué se intentó, cuándo y con qué resultado, incluso tras reiniciar la aplicación.
- Registrar también las solicitudes de respuesta dirigidas a otros roles de la obra y su resultado: quién fue consultado, sobre qué propuesta o partida, cuándo se preguntó y si respondió, rechazó o sigue pendiente. El chat y las notificaciones identificarán al interlocutor y presentarán su respuesta o la ausencia de respuesta sin atribuirla a otra persona.
- Ampliar `evaluar_cuadrillas` y `redistribuir_carga` para comparar planes del caso dentro de la ventana de anticipación de su obra. Considerar conservar el plan vigente, recuperar bloques por separado, cambiar de frente, usar una cuadrilla habilitada, desplazar bloques a horarios disponibles y simular el reparto de stock libre o de reservas de las asignaciones afectadas.
- Después de una negativa o un dato operativo nuevo, registrar qué se bloqueó y volver a buscar. Comparar trabajo recuperado, horas-hombre ociosas, atraso y material requerido por unidad. Si las opciones implican pérdidas distintas, mostrarlas a terreno y pedirle su prioridad. Si falta un dato, explicar cómo desbloquea la búsqueda.
- En el chat, preguntar qué le parece la propuesta y permitir pedir otra, aportar antecedentes o suspender las propuestas de ese caso por ahora. Mantener la búsqueda reanudable y exigir aprobación de terreno y conformidad de cada empresa afectada para aplicar una propuesta concreta.
- El alcance propuesto reutiliza compras propias según D8, el canal de proveedor según D5 y las atribuciones de terreno según D1 y P5. La optimización global del plan, la emisión o modificación de OC, los canales nuevos, un cargo nuevo de jefe de obra, la sustitución de materiales y la reprogramación autónoma quedan fuera.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `agent-tools` — amplía el catálogo de chat, la revisión de partidas, la interpretación y la memoria de contacto. Incorpora la búsqueda comparable e iterativa de planes por caso bajo las compuertas humanas.

## Impact

- **Evidencia local.** [alternatives.ts](../../../../packages/engine/src/alternatives.ts) solo evalúa P-TAB, exige una misma cuadrilla para los bloques afectados y recomienda por cantidad de material en el caso comparable. [catalogo.ts](../../../../packages/agent/src/tools/catalogo.ts) y [revisar.ts](../../../../packages/agent/src/orquestador/revisar.ts) generan propuestas por caminos distintos. [proposal-decision.ts](../../../../packages/agent/src/orquestador/proposal-decision.ts) devuelve `replacement: null` tras la declinación. [respuesta-proveedor.ts](../../../../packages/agent/src/orquestador/respuesta-proveedor.ts) escoge la última consulta del proveedor y [proveedor.ts](../../../../packages/agent/src/canales/proveedor.ts) registra el resultado de contacto después del envío.
- **Slices.** S0 y S2 producen los datos de compra, S3 usa las consultas y el historial de WhatsApp, S1 calcula la cobertura, S4 busca alternativas y S5 registra acciones y decisiones. El diseño detalla el intercambio con persistencia y sus consumidores del chat y de auditoría.
- **Cambios relacionados.** El canal y la tarjeta de conformidad provienen de [add-live-multiuser-chat](../../add-live-multiuser-chat/proposal.md), aún abierto. [coordinate-material-shortage](../../coordinate-material-shortage/proposal.md) conserva una referencia histórica a seis herramientas y el escenario mínimo de aviso tras la negativa. Revisar esos deltas con sus dueños antes de sincronizar, para que no reintroduzcan el catálogo anterior ni reduzcan el seguimiento a un aviso.
- **Hipótesis [R].** Las señales verificables ayudarán a resolver respuestas inéditas. Para el Track 2, comparar el plan vigente con una alternativa parcial y una alternativa de otra cuadrilla tras una negativa permitirá observar cuántas horas-hombre se recuperan, qué atraso queda y qué stock se compromete. El ensayo incluirá una disyuntiva que deba resolver terreno y un caso sin alternativa factible. [Bases v4](../../../../docs/investigacion/01-bases-y-estrategia.md) · [Matriz del jurado](../../../../docs/equipo-hackathon/JURADO.md)
