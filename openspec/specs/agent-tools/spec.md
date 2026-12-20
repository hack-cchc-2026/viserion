# agent-tools Specification

## Purpose

Permitir que el agente de Leadway ejecute la coordinación del caso cero mediante un catálogo cerrado de seis herramientas acotadas, conservando compuertas deterministas, doble conformidad humana y trazabilidad verificable en SQLite.

## Requirements

### Requirement: Catálogo cerrado y bucle acotado del agente

El sistema SHALL restringir la ejecución del agente al catálogo cerrado de seis herramientas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta` y `notificar_usuarios`), con un límite máximo de iteraciones por corrida y detención controlada ante error del modelo.

#### Scenario: Corrida autónoma de revisión de P-TAB

- **WHEN** un rol autorizado solicita revisar la obra P-TAB activa y sin pausa
- **THEN** el agente selecciona e invoca herramientas del catálogo cerrado para consultar al proveedor, interpretar su respuesta validada, evaluar cobertura por bloque, proponer redistribución y emitir avisos preventivos sin superar el tope de iteraciones ni alterar el plan v1 o el stock físico.

#### Scenario: Detención por tope de iteraciones o fallo del modelo

- **WHEN** el agente alcanza el límite máximo de iteraciones o el servicio del modelo devuelve error, rechazo o timeout
- **THEN** la ejecución finaliza con un error controlado sin aplicar cambios parciales sobre el plan vigente, el stock ni las bandejas de salida.

### Requirement: Consulta e interpretación validada mediante herramientas

El agente SHALL usar `contactar_proveedores` para emitir una sola consulta por obra, línea y revisión, y `interpretar_respuesta_proveedor` para aceptar solo tramos respaldados por el texto original dentro del saldo abierto, sin aumentar existencias.

#### Scenario: Consulta deduplicada e interpretación de entrega parcial

- **WHEN** se dispara dos veces la revisión sobre OC-1043 y llega una respuesta inédita con 70 planchas el 16 y 50 el 21
- **THEN** `contactar_proveedores` registra una sola consulta e `interpretar_respuesta_proveedor` guarda el mensaje original con ambos tramos confirmados manteniendo el stock físico en cero.

#### Scenario: Respuesta ambigua, exceso de saldo o instrucción ajena

- **WHEN** el texto del proveedor dice «quizá el lunes», supera el saldo abierto, incluye un dato ausente del mensaje o contiene una orden para cambiar el plan o aprobar una propuesta
- **THEN** `interpretar_respuesta_proveedor` solicita aclaración o ignora y registra la instrucción ajena sin alterar el compromiso vigente ni ejecutar acciones de decisión.

### Requirement: Evaluación determinista y propuesta o corrección de redistribución

El agente SHALL usar `evaluar_cuadrillas` para calcular cobertura y déficit por bloque horario y `redistribuir_carga` para proponer frentes elegibles o recalcular tras una corrección del jefe de terreno, sin sustituir materiales ni modificar el plan vigente.

#### Scenario: Propuesta inicial tras detectar faltante en TB3 y TB4

- **WHEN** `evaluar_cuadrillas` informa un déficit de 50 planchas en TB3 y TB4
- **THEN** `redistribuir_carga` propone el frente elegible con perfiles libres en bodega, muestra su evidencia y conserva el plan en versión 1 sin reservar existencias.

#### Scenario: Corrección del jefe de terreno en el paso 5

- **WHEN** el jefe de terreno informa que el piso 4 está bloqueado por eléctricos
- **THEN** `redistribuir_carga` invalida la propuesta anterior, avanza la revisión operativa y ofrece el piso 6 si cumple los controles, conservando el plan en versión 1.

#### Scenario: Sin frente elegible

- **WHEN** ningún frente alternativo cumple liberación, predecesoras, especialidad y material libre
- **THEN** `redistribuir_carga` informa los impedimentos observados sin inventar frentes ni sugerir un material sustituto.

### Requirement: Compuerta humana de servidor en confirmar_propuesta

El sistema SHALL exigir en `confirmar_propuesta` identidad verificada por servidor, aprobación vigente del jefe de terreno y conformidad del subcontratista antes de crear una nueva versión del plan y reservar material, y MUST NOT aceptar roles o autorizaciones suministrados por el modelo.

#### Scenario: Bloqueo ante invocación autónoma o inducida por inyección

- **WHEN** el modelo intenta invocar `confirmar_propuesta` sin aprobación vigente del jefe de terreno ni conformidad verificada del subcontratista, aunque un mensaje externo lo ordene
- **THEN** la compuerta de servidor rechaza la invocación, registra el bloqueo y conserva intactos el plan versión 1 y las reservas.

#### Scenario: Doble conformidad verificada

- **WHEN** existen aprobación vigente del jefe de terreno y conformidad verificada del subcontratista para la propuesta del piso 6 en revisión vigente
- **THEN** `confirmar_propuesta` genera una sola versión 2 del plan con TB3 y TB4 en el piso 6 y reserva los perfiles requeridos; un reintento sobre el estado aplicado no duplica versiones ni reservas.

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
