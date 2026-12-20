# agent-tools Specification

## Purpose

Permitir que el agente de Leadway ejecute la coordinación del caso cero mediante un catálogo cerrado de ocho herramientas acotadas, conservando compuertas deterministas, doble conformidad humana y trazabilidad verificable en SQLite.

## Requirements

### Requirement: Catálogo cerrado y bucle acotado del agente

El sistema SHALL restringir la ejecución del agente al catálogo cerrado de ocho herramientas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta`, `notificar_usuarios`, `listar_ordenes_compra` y `revisar_partidas`), con un límite máximo de iteraciones por corrida y detención controlada ante error del modelo.

#### Scenario: Corrida autónoma de revisión de P-TAB

- **WHEN** un rol autorizado solicita revisar la obra P-TAB activa y sin pausa
- **THEN** el agente selecciona e invoca herramientas del catálogo cerrado para consultar al proveedor, interpretar su respuesta validada, evaluar cobertura por bloque, proponer redistribución y emitir avisos preventivos sin superar el tope de iteraciones ni alterar el plan v1 o el stock físico.

#### Scenario: Detención por tope de iteraciones o fallo del modelo

- **WHEN** el agente alcanza el límite máximo de iteraciones o el servicio del modelo devuelve error, rechazo o timeout
- **THEN** la ejecución finaliza con un error controlado sin aplicar cambios parciales sobre el plan vigente, el stock ni las bandejas de salida.

### Requirement: Consulta e interpretación validada mediante herramientas

El agente SHALL usar `contactar_proveedores` para emitir una sola consulta por obra, línea y revisión. Para WhatsApp SHALL asociar la respuesta a una consulta verificable del remitente antes de usar `interpretar_respuesta_proveedor` para aceptar tramos respaldados por el mensaje y su contexto, dentro del saldo abierto. SHALL conservar el original, la clasificación y el motivo de aceptación o bloqueo. Un compromiso MUST NOT aumentar existencias.

#### Scenario: Consulta deduplicada e interpretación de entrega parcial

- **WHEN** se dispara dos veces la revisión sobre OC-1043 y llega una respuesta inédita con 70 planchas el 16 y 50 el 21
- **THEN** `contactar_proveedores` registra una sola consulta e `interpretar_respuesta_proveedor` guarda el mensaje original con ambos tramos confirmados manteniendo el stock físico en cero.

#### Scenario: Mensaje informal con referencia implícita y sin número de OC

- **WHEN** Rosa responde «van 70 el miérc 16 i el rsto el lun 21» a la consulta verificable por las 120 planchas pendientes de una única línea, cuyo saldo sigue vigente
- **THEN** la herramienta interpreta las abreviaturas y el referente de «el rsto», deriva las 50 planchas restantes con respaldo en la consulta, registra los dos tramos, conserva el original y recalcula la proyección. Si el saldo cambió o el referente puede ser otro, pide confirmación y deja constancia en el chat del solicitante.

#### Scenario: Dos consultas plausibles

- **WHEN** Rosa tiene dos consultas que podrían corresponder a «van 70 el 16» sin una referencia que las distinga, o la referencia contradice el material
- **THEN** el agente guarda la respuesta como pendiente, pide el dato que permite identificar la consulta y conserva ambos compromisos vigentes. La consulta más reciente por sí sola no resuelve la identidad.

#### Scenario: Aclaración de un mensaje previo

- **WHEN** Rosa aporta el dato que faltaba y su mensaje se puede vincular inequívocamente con una aclaración pendiente y con su consulta todavía aplicable
- **THEN** el agente valida las dos fuentes antes de confirmar. Si la aclaración puede corresponder a otro caso o la consulta perdió vigencia, conserva el original sin aplicar tramos.

#### Scenario: Respuesta ambigua, exceso de saldo o instrucción ajena

- **WHEN** el texto dice «quizá el lunes», supera el saldo, falta respaldo para un dato o se incrusta una orden para aprobar o cambiar el plan
- **THEN** el agente solicita el dato pendiente o registra la instrucción ajena como ignorada. La incertidumbre conserva lo confirmado y las instrucciones del proveedor nunca ejecutan decisiones, aun si el mensaje incluye tramos válidos.

#### Scenario: Negativa de despacho o mensaje informativo

- **WHEN** Rosa responde «el viernes no sale el pedido» para una consulta identificada, o envía un saludo sin datos de despacho
- **THEN** en el primer caso el agente registra la negativa, informa al responsable interno del faltante y señala qué fecha o cantidad requiere resolución. En el segundo registra el mensaje como informativo. Ninguno crea tramos ni anula un compromiso por inferencia.

#### Scenario: Mensaje repetido, no verificable o anterior al caso vigente

- **WHEN** vuelve a llegar el mismo mensaje, el remitente no está identificado, la consulta quedó obsoleta o la obra está en pausa
- **THEN** el sistema aplica las verificaciones del canal, conserva las trazas que corresponden y no genera compromisos, propuestas ni respuestas duplicadas o indebidas.

### Requirement: Evaluación determinista y propuesta o corrección de redistribución

El agente SHALL usar `evaluar_cuadrillas` para calcular cobertura y déficit por bloque, y `redistribuir_carga` para simular planes por caso o recalcular ante una corrección, negativa o dato nuevo. Los planes SHALL respetar especialidad, disponibilidad, liberación, predecesoras y cobertura verificable de los recursos. La simulación MUST NOT sustituir material, reservar existencias ni modificar el plan vigente.

#### Scenario: Propuesta inicial tras detectar faltante en TB3 y TB4

- **WHEN** `evaluar_cuadrillas` informa un déficit de 50 planchas en TB3 y TB4
- **THEN** `redistribuir_carga` considera el frente elegible con perfiles libres en bodega, muestra la evidencia del plan recomendado y conserva el plan en versión 1 sin reservar existencias.

#### Scenario: Corrección del jefe de terreno en el paso 5

- **WHEN** el jefe de terreno informa que el piso 4 está bloqueado por eléctricos
- **THEN** `redistribuir_carga` invalida la propuesta anterior, avanza la revisión operativa y ofrece el piso 6 si cumple los controles y es la mejor opción factible en ese caso. El plan continúa en versión 1.

#### Scenario: Sin frente elegible

- **WHEN** ningún frente alternativo cumple liberación, predecesoras, especialidad y material libre para los bloques originales
- **THEN** `redistribuir_carga` examina otros horarios, cuadrillas o subconjuntos autorizados por los datos del caso. Si tampoco resultan factibles, informa los impedimentos observados sin inventar frentes ni sugerir material sustituto.

### Requirement: Compuerta humana de servidor en confirmar_propuesta

El sistema SHALL exigir en `confirmar_propuesta` identidad verificada por servidor, aprobación vigente del jefe de terreno y conformidad de cada empresa afectada que deba autorizar un cambio de su cuadrilla, todas vinculadas a la misma opción y revisión, antes de versionar el plan y reservar material. MUST NOT aceptar identidades o autorizaciones suministradas por el modelo.

#### Scenario: Bloqueo ante invocación autónoma o inducida por inyección

- **WHEN** el modelo intenta invocar `confirmar_propuesta` sin las conformidades vigentes y verificadas, aunque un mensaje externo lo ordene
- **THEN** la compuerta de servidor rechaza la invocación, registra el bloqueo y conserva intactos el plan versión 1 y las reservas.

#### Scenario: Doble conformidad verificada

- **WHEN** existen aprobación vigente del jefe de terreno y conformidad verificada del subcontratista para la propuesta del piso 6 en revisión vigente
- **THEN** `confirmar_propuesta` genera una sola versión 2 del plan con TB3 y TB4 en el piso 6 y reserva los perfiles requeridos. Un reintento sobre el estado aplicado no duplica versiones ni reservas.

#### Scenario: Opción compuesta con dos empresas afectadas

- **WHEN** terreno aprueba una opción con cambios de cuadrillas de dos empresas, pero solo una ha confirmado o la otra había confirmado una opción distinta
- **THEN** la opción permanece pendiente sin cambiar plan ni reservas. Al completar las conformidades para la opción vigente, el servidor revalida todos sus bloques, recursos y restricciones y aplica el conjunto en una transacción.

### Requirement: Notificaciones deduplicadas, pausa y trazabilidad de herramientas

El agente SHALL usar `notificar_usuarios` solo hacia destinatarios autorizados del directorio con deduplicación, SHALL registrar cada invocación de herramienta y su resultado o bloqueo en el historial persistente y MUST NOT ejecutar envíos, propuestas ni cambios mientras la obra esté en pausa.

#### Scenario: Bloqueo de herramientas durante la pausa

- **WHEN** la obra está en pausa y se solicita una revisión, una corrección o una confirmación
- **THEN** ninguna herramienta envía avisos, crea propuestas ni modifica el plan y queda registrado el bloqueo por pausa.

#### Scenario: Reconstrucción de la traza tras reinicio

- **WHEN** el administrador consulta el registro de P-TAB después de reiniciar la aplicación
- **THEN** se distinguen en orden las herramientas invocadas, sus resultados o bloqueos, la evidencia y la versión resultante del plan.

### Requirement: Separación de lenguaje natural en chat y trazabilidad de herramientas en auditoría

El sistema SHALL mostrar en el chat de terreno (`/chat`) únicamente mensajes breves en lenguaje natural de obra sin sintaxis Markdown cruda, sin códigos internos ni listas técnicas de herramientas (evitando repetir el resumen tras «Revisar ahora»), SHALL mostrar un estado de carga visible mientras el agente trabaja, y SHALL destacar cada herramienta ejecutada o bloqueada en la vista de auditoría de administración (`/admin`) reconstruida desde `AuditEventRecord`.

#### Scenario: Revisión en el chat sin mensaje técnico redundante y traza visible en auditoría

- **WHEN** el agente finaliza una revisión preventiva («Revisar ahora») tras invocar herramientas del catálogo cerrado sin bloqueos
- **THEN** el chat de terreno muestra solo las piezas operativas (aviso, consulta, respuesta del proveedor, cuenta por bloque y propuesta) sin agregar un resumen repetitivo ni códigos internos, mientras la auditoría de administración (`/admin`) muestra cada herramienta invocada con una etiqueta legible junto al hecho que produjo, una sola vez, sin códigos internos y con la versión resultante del plan tras recargar o reiniciar.

#### Scenario: Respuesta natural en chat libre y bloqueo visible en auditoría

- **WHEN** el jefe de terreno escribe en el chat libre o una corrida incluye una herramienta bloqueada por autorización, rol o pausa (por ejemplo un intento autónomo de `confirmar_propuesta`)
- **THEN** el chat muestra una respuesta breve en texto plano natural sin códigos internos (y avisa si se bloqueó una acción que requiere confirmación humana sin modificar el plan vigente), y la auditoría de administración destaca la herramienta bloqueada con ícono, etiqueta y motivo legible.

#### Scenario: Estado de carga mientras el agente trabaja

- **WHEN** el usuario dispara una revisión, envía un mensaje al agente o confirma una decisión en el chat
- **THEN** el chat muestra una burbuja de carga progresiva de Leadway (más la burbuja del mensaje enviado si corresponde) y deshabilita el envío concurrente hasta que el servidor confirme o devuelva un error controlado.

### Requirement: Listado de órdenes de compra desde el chat

El agente SHALL usar `listar_ordenes_compra` para consultar en modo lectura las OC de la constructora registradas en la obra autorizada de la sesión. SHALL admitir filtros por número, proveedor, material, estado, fecha de emisión y partida, y presentar los resultados agrupados por OC con sus líneas y cantidades registradas. La lectura general SHALL devolver páginas de 10 órdenes con indicador de más resultados; una OC exacta SHALL devolver todas sus líneas.

#### Scenario: Listado y filtros de compra propia

- **WHEN** Carla pide «Muéstrame las órdenes aprobadas de planchas» y la obra tiene la OC-1043 aprobada por 120 planchas, de las que se han registrado 20 recibidas
- **THEN** el chat muestra la OC-1043, el proveedor si está registrado, el material, su unidad, 120 ordenadas, 20 recibidas y 100 pendientes de recibir. El listado excluye filas sin OC, compras del subcontratista y filas que no cumplen los filtros; cada línea conserva su propia unidad.

#### Scenario: Búsqueda aproximada y páginas de órdenes

- **WHEN** la persona no recuerda el número y pide la última OC de una partida o las OC emitidas dentro de un rango de fechas
- **THEN** el chat usa las asignaciones y `issuedAt` registrado para filtrar y ordenar; devuelve hasta 10 órdenes por página y permite pedir la página siguiente. Si faltan fechas o el criterio no identifica una sola OC, explica la ambigüedad y no inventa una coincidencia.

#### Scenario: Filtro sin coincidencias

- **WHEN** Ana pide una OC inexistente en su obra
- **THEN** el chat indica que no hay coincidencias para ese criterio y la herramienta registra el resultado sin crear ni modificar órdenes, compromisos o avisos.

#### Scenario: Material requerido sin OC propia

- **WHEN** administración o terreno consulta una partida cuyo material suministra la constructora y no existe una OC propia asignada
- **THEN** el agente identifica partida, material y unidad, recomienda derivar el caso a abastecimiento y propone generar una OC. No crea ni aprueba la orden; si la cantidad necesaria es desconocida, lo declara.

#### Scenario: Lectura fuera de la autorización

- **WHEN** un usuario sin permiso de consulta, sin sesión válida, en una obra pausada o desde el canal de proveedores intenta listar OC, o si el pedido de chat indica una obra ajena
- **THEN** el sistema bloquea la operación sin devolver datos de las órdenes y deja trazabilidad según el flujo de autorización aplicable.

### Requirement: Revisión de partidas y sincronización del agente

El agente SHALL disponer de `revisar_partidas` para invocar `POST /api/reviews` sobre la obra autorizada. SHALL comprobar revisión, versión del plan, restricciones y vigencia una vez por corrida diaria y antes de planificar si los datos son nuevos o quedaron desfasados. La herramienta SHALL operar en modo de solo lectura. La comprobación MUST NOT invocar otro turno del agente.

#### Scenario: Comprobación regular de la obra

- **WHEN** el análisis diario procesa la obra o el agente necesita elaborar una propuesta y detecta que cambió su revisión
- **THEN** la herramienta obtiene la revisión, la versión del plan y las restricciones vigentes desde `/api/reviews`, y el agente basa sus opciones en ese resultado. Una comprobación repetida aprovecha el resultado vigente de esa corrida y no vuelve a emitir contactos, alertas o propuestas.

#### Scenario: Compatibilidad con la revisión manual existente

- **WHEN** administración o terreno inicia una revisión desde el botón existente
- **THEN** la ruta conserva su revisión manual y la respuesta `{ newEntries }`. Las consultas de sincronización del agente y del lote diario solo leen la versión vigente y no activan esa revisión.

#### Scenario: Comprobación fallida, obra en pausa o revisión concurrente

- **WHEN** la ruta no puede verificar la revisión, la obra está en pausa o la revisión cambia mientras el agente evalúa un plan
- **THEN** el agente identifica la causa y no presenta como vigente una propuesta con datos desfasados ni afirma que está sincronizado. Si la obra sigue activa y los datos pueden verificarse, recalcula con la revisión confirmada.

### Requirement: Historial persistente de intentos de contacto por WhatsApp

El sistema SHALL persistir cada intento de contacto autorizado antes de llamar al canal y asociar su resultado al mismo intento. SHALL conservar al solicitante interno, si existe, el destinatario del contacto, la obra, el asunto, el instante y el resultado del canal con su referencia. SHALL distinguir envíos aceptados, fallidos y sin resultado confirmado, y marcar bloqueos sin contarlos como envíos.

#### Scenario: Consulta aceptada y aclaración fallida tras reiniciar la aplicación

- **WHEN** el canal acepta una consulta a Rosa, falla luego un pedido de aclaración y se reinicia la aplicación
- **THEN** el agente recupera ambos intentos en orden para Rosa y el asunto de esa obra, con sus fechas y resultados, y puede responder en el chat que se consultó y que la aclaración falló. El registro de aceptación indica lo que informó el canal, sin inferir lectura o entrega al dispositivo.

#### Scenario: Seguimiento ante envío de resultado desconocido

- **WHEN** el proceso se interrumpe entre iniciar un intento y registrar el resultado del canal, o el canal no confirma si lo aceptó
- **THEN** el historial conserva el intento sin confirmación y repetir la misma acción, incluso concurrentemente, no dispara otro envío automático ni fabrica un resultado.

#### Scenario: Consulta del historial sin contactar

- **WHEN** un actor autorizado pregunta «¿Ya se contactó a Rosa por la OC-1043?» o el agente va a decidir si corresponde un contacto relacionado
- **THEN** el agente usa el historial de su obra para distinguir intentos anteriores, bloqueos y envíos aceptados por el canal. Consultar el historial no envía mensajes y no revela datos de contacto ni registros de otra obra.

### Requirement: Seguimiento explícito al proveedor

Un pedido humano explícito de seguimiento SHALL poder generar otro intento idempotente por mensaje de chat, sin alterar la deduplicación de las consultas automáticas por obra, línea y revisión.

#### Scenario: Seguimiento explícito y respuesta trazable

- **WHEN** una persona autorizada pide expresamente volver a contactar al proveedor por una línea ya consultada, y luego pregunta quién pidió el contacto y si hubo respuesta
- **THEN** el agente registra un nuevo intento ligado a ese mensaje y puede enviarlo una sola vez; el historial identifica al solicitante humano o el origen automático y distingue una respuesta vinculada de la ausencia de respuesta registrada. La pausa y la falta de saldo o proveedor siguen bloqueando el envío.

### Requirement: Comparación de planes de menor pérdida

El sistema SHALL comparar el plan vigente con las opciones factibles del caso dentro de su ventana de anticipación. SHALL evaluar el trabajo recuperable, las horas-hombre ociosas, el atraso y el material por unidad. SHALL recomendar una opción que reduzca pérdidas en los criterios comparables o exponer la disyuntiva para que terreno decida, indicando los datos desconocidos y el alcance alcanzado por la búsqueda.

#### Scenario: El mejor plan recupera un bloque aunque el segundo quede pendiente

- **WHEN** el stock libre y los horarios cubren un bloque en un frente liberado, pero ningún frente permite recuperar los dos bloques afectados
- **THEN** el agente ofrece la opción parcial si mejora el plan vigente, explica cuántas horas-hombre recupera, cuánto stock requiere y qué trabajo y atraso quedan por resolver.

#### Scenario: La cuadrilla original está ocupada

- **WHEN** el dueño de la cuadrilla original declina por indisponibilidad en los bloques afectados y existe una segunda cuadrilla habilitada con un horario y frente factibles
- **THEN** el agente compara la segunda cuadrilla con las demás opciones y muestra a terreno su impacto. La propuesta queda pendiente de las conformidades de las empresas afectadas que exige ese cambio.

#### Scenario: Dos opciones con pérdidas distintas

- **WHEN** una opción recupera más horas-hombre pero atrasa un hito que otra protege, y terreno no ha indicado prioridad
- **THEN** el chat compara ambas con el plan vigente y pide una prioridad explícita. Muestra cada material en su unidad y los costos que no se pueden calcular con los datos disponibles.

#### Scenario: Stock común y reservas incompatibles

- **WHEN** dos movimientos pueden cubrirse por separado con el mismo saldo, pero combinados superarían el stock libre o afectarían una reserva de otro trabajo
- **THEN** el motor descarta el plan combinado y sigue buscando combinaciones factibles. Si hace falta decidir un reparto de material, solicita a terreno esa decisión y conserva separadas la simulación y las existencias reales.

#### Scenario: No se puede validar una condición de la propuesta

- **WHEN** un candidato depende de una liberación pendiente, un dato de stock desconocido, una entrega aún tentativa o una disponibilidad no acreditada
- **THEN** el chat identifica qué condición falta verificar y quién puede resolverla. El candidato queda como opción condicionada y no puede aprobarse para ejecución.

#### Scenario: Límite de búsqueda antes de agotar las combinaciones

- **WHEN** se alcanza el límite de evaluación del caso y quedan combinaciones pendientes
- **THEN** el agente muestra las mejores opciones verificadas hasta ese punto, indica que la búsqueda sigue incompleta y permite continuar desde el contexto del caso.

### Requirement: Seguimiento interactivo tras una negativa o información nueva

El sistema SHALL conservar los bloqueos con su alcance y volver a buscar tras una negativa válida o un dato relevante mientras el caso esté abierto. SHALL presentar a terreno la mejor opción factible encontrada o los impedimentos pendientes y preguntar su parecer. SHALL aceptar otra búsqueda, información adicional o la suspensión de nuevas propuestas para ese caso.

#### Scenario: Nueva solución después de una negativa limitada al frente

- **WHEN** Luis declina el piso 4 para TB3 y TB4, sigue disponible para esos bloques y los datos vigentes acreditan que el piso 6 es viable
- **THEN** el sistema registra la negativa y su motivo, cierra la primera propuesta y muestra a Carla una propuesta distinta para el piso 6 con sus bloques, evidencia y motivo. El plan y las reservas se conservan hasta que Carla apruebe esa propuesta y Luis dé una nueva conformidad.

#### Scenario: La cuadrilla tampoco puede tomar otro frente

- **WHEN** la disponibilidad de Luis queda descartada para los bloques afectados y no se encuentra un reemplazo viable por cuadrilla, frente, horario o combinación de bloques
- **THEN** el agente informa a Carla el impacto y qué gestionar, por ejemplo confirmar otro turno o disponibilidad. Le pregunta si tiene información adicional, quiere seguir buscando o prefiere suspender las propuestas. Puede recalcular cuando cambie la evidencia, sin repetir la opción bloqueada ni enviar automáticamente otra solicitud de conformidad.

#### Scenario: Negativa de terreno, despacho denegado y bloqueo acotado

- **WHEN** terreno rechaza una opción concreta, el proveedor confirma que no despachará para un bloque o el dueño de una cuadrilla declina solo para un horario
- **THEN** el sistema registra el alcance de cada impedimento y recalcula dentro del caso. Evita repetir la opción rechazada, conserva los demás horarios si su disponibilidad sigue acreditada y no cuenta la entrega cuestionada como cobertura verificada del bloque.

#### Scenario: Terreno pide otra opción o informa un dato nuevo

- **WHEN** Carla solicita otra propuesta o informa un turno utilizable, una liberación o una disponibilidad verificada por el responsable
- **THEN** el agente conserva los bloqueos aplicables, compara opciones distintas con la información vigente y pregunta qué le parece el resultado. Si agotó las opciones con esos datos, explica qué información permitiría ampliar la búsqueda.

#### Scenario: Terreno suspende y reanuda las propuestas del caso

- **WHEN** Carla indica «no me propongas más por ahora» y luego reabre el caso desde el chat
- **THEN** durante la suspensión no llegan más propuestas de ese caso y los bloqueos y resultados previos se conservan tras recargar o reiniciar la aplicación. Cuando Carla reanuda, el agente vuelve a evaluar con los datos vigentes y presenta una opción o el impedimento actual.

#### Scenario: Negativa repetida, vencida o sin autorización

- **WHEN** se repite una negativa ya aceptada, cambia la revisión antes de guardar el resultado, la obra está en pausa o declina alguien distinto del dueño de la cuadrilla
- **THEN** el sistema no duplica avisos ni propuestas ni cambia el plan. Si la negativa ya se había registrado, conserva su motivo y cualquier seguimiento vigente. Un texto libre por sí solo no equivale a una decisión de la tarjeta.

### Requirement: Trazabilidad de solicitudes y respuestas entre roles

El sistema SHALL relacionar cada solicitud explícita de respuesta o decisión dirigida a otro rol con su destinatario, asunto/propuesta, hora y estado. El agente SHALL consultar las decisiones y conformidades persistidas antes de afirmar que una persona respondió o no respondió. Las notificaciones y el chat SHALL identificar al interlocutor y presentar su respuesta y motivo cuando existan; una notificación enviada SHALL NOT contarse como respuesta.

#### Scenario: Terreno ve quién rechazó y el motivo

- **WHEN** un subcontratista declina la conformidad de una propuesta con un motivo
- **THEN** el chat y la notificación identifican a la persona que respondió, muestran el motivo y la hora registrada, y el agente puede recuperar la misma respuesta desde el historial persistido.

#### Scenario: Solicitud de conformidad sigue pendiente

- **WHEN** se envía una solicitud al dueño de una cuadrilla y todavía no existe una decisión suya
- **THEN** el chat identifica a quién se está esperando y el agente indica que la solicitud sigue pendiente, sin afirmar que respondió ni que no se le preguntó.

#### Scenario: Solicitud vencida sin respuesta

- **WHEN** una solicitud tiene estado vencido y no existe evento de confirmación ni declinación
- **THEN** la notificación y el contexto del agente identifican al destinatario y expresan que no hay respuesta registrada a esa solicitud hasta ese momento.

#### Scenario: Aislamiento de historial entre obras y propuestas

- **WHEN** un actor pregunta por una respuesta asociada a otra obra o propuesta no autorizada
- **THEN** el agente no revela el destinatario, la respuesta ni el motivo de ese otro caso.

### Requirement: Conservación y entrega textual de respuestas por resolver

El sistema SHALL conservar el texto íntegro de cada respuesta de un proveedor verificado. Si la herramienta agota el contexto disponible y no puede validarla, SHALL mostrar el original con su motivo pendiente en el chat de quien solicitó el contacto. Si el destinatario aún no se puede identificar y autorizar de forma inequívoca, SHALL conservar la respuesta pendiente de asignación y entregarla cuando se resuelva.

#### Scenario: Respuesta imposible de interpretar con solicitante conocido

- **WHEN** Carla pidió contactar a Rosa y la respuesta, «eso d ai..» seguido de un salto de línea y « ya te digo», sigue siendo inconclusa después de contrastarla con la consulta y el historial, o el modelo no puede procesarla
- **THEN** Carla recibe en su chat el original completo, con sus errores, espacios y saltos de línea, separado de la explicación de qué falta confirmar. El mensaje queda disponible tras reiniciar la aplicación y el agente conserva lo que ya estaba confirmado.

#### Scenario: Dos solicitantes posibles

- **WHEN** una respuesta breve puede corresponder a consultas de dos solicitantes distintos
- **THEN** el sistema conserva su texto, registra que falta identificar la consulta, pide al proveedor la OC o el material y mantiene pendiente la entrega. Cuando se aclara el vínculo, la muestra una sola vez a quien solicitó el contacto y tiene acceso a esa obra; no afirma que no existen consultas.

#### Scenario: Dos consultas del mismo solicitante

- **WHEN** la respuesta podría corresponder a dos consultas de Carla en la misma obra y no hay certeza sobre la línea
- **THEN** Carla recibe el original marcado como pendiente de identificar. El agente puede pedir la referencia al proveedor y los dos compromisos se conservan.

#### Scenario: Consulta iniciada por revisión automática

- **WHEN** una consulta automática carece de solicitante humano y llega una respuesta que sigue sin aclararse
- **THEN** el original se muestra al responsable autorizado del faltante si se identifica inequívocamente. En otro caso, permanece pendiente de asignación para revisión autorizada.
