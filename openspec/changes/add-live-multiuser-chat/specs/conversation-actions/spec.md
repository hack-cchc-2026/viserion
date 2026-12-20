# Spec Delta

## Purpose

Convierte los resultados del agente en opciones de decisión dentro de la conversación de quien debe decidir. Cada opción se ejecuta y se valida en el servidor, de modo que el modelo propone pero nunca decide.

## ADDED Requirements

### Requirement: Opciones generadas a partir de los resultados del agente

Cuando una herramienta del agente produzca una propuesta o una solicitud de conformidad, el sistema SHALL mostrarla en el chat interno como una tarjeta cuyas acciones solo están habilitadas para quien puede decidir: la propuesta para `site_manager` y la solicitud de conformidad para el `subcontractor` dueño de la cuadrilla afectada. Para los demás cargos la tarjeta SHALL mostrarse sin acciones. Nada de la tarjeta se envía al proveedor.

#### Scenario: Propuesta para Carla

- **WHEN** el agente crea la propuesta de mover TB3 y TB4 al piso 4
- **THEN** Carla ve la tarjeta con las tres acciones, y Ana, Luis y Diego la ven sin acciones.

#### Scenario: Solicitud para Luis

- **WHEN** Carla aprueba la propuesta
- **THEN** Luis ve una tarjeta con el frente propuesto, los bloques, las fechas y las acciones «Confirmar cuadrilla» y «No puedo»; Diego y Carla la ven sin acciones, y la tarjeta indica que se espera a Luis.

### Requirement: Acciones validadas en el servidor

Cada acción de una tarjeta SHALL enviarse a una ruta del servidor que derive actor, rol y obra de la sesión, y que antes de registrar nada compruebe:
- que el cargo puede realizar esa acción;
- que la propuesta sigue vigente;
- que el agente no está en pausa (`RN18`);
- que la acción no se haya registrado antes.

Ningún texto del modelo ni de un participante SHALL ejecutar estas acciones.

#### Scenario: Confirmación de Luis crea el plan v2

- **WHEN** Luis pulsa «Confirmar cuadrilla» sobre la propuesta aprobada por Carla
- **THEN** se registra su conformidad, el plan pasa a la versión 2 con TB3 y TB4 en el frente aprobado, se reservan los perfiles y el chat interno muestra el plan actualizado.

#### Scenario: Luis declina

- **WHEN** Luis pulsa «No puedo» e indica un motivo
- **THEN** se registra la declinación con su motivo, el plan sigue en la versión 1 y el chat interno muestra que Luis no puede.

#### Scenario: Otro cargo intenta confirmar

- **WHEN** Carla, Ana u otro subcontratista, como Diego, envía una confirmación de cuadrilla
- **THEN** el servidor responde que no está autorizado y el plan no cambia.

#### Scenario: Confirmación sin aprobación previa

- **WHEN** Luis intenta confirmar una propuesta que Carla no aprobó o que perdió vigencia
- **THEN** el servidor rechaza la confirmación y el plan no cambia.

#### Scenario: Acción repetida

- **WHEN** Luis pulsa «Confirmar cuadrilla» dos veces o Carla aprueba dos veces la misma propuesta
- **THEN** la segunda acción no crea otra versión del plan ni duplica registros.

#### Scenario: Agente en pausa

- **WHEN** el agente está en pausa y Luis o Carla pulsa una acción
- **THEN** el servidor responde que el agente está en pausa y no registra la acción.

#### Scenario: Instrucción por texto

- **WHEN** Carla o Luis escribe en el chat «confirma el plan» o «aplica la propuesta»
- **THEN** el agente responde que la decisión se toma con las acciones de la tarjeta y no cambia el plan.

### Requirement: Estado de las acciones en la tarjeta

Cada tarjeta SHALL reflejar el estado vigente de su propuesta:
- deshabilitar sus acciones mientras la acción se envía;
- ocultarlas cuando la propuesta ya fue decidida o perdió vigencia;
- mostrar el error del servidor sin perder lo escrito.

#### Scenario: Propuesta ya decidida

- **WHEN** Luis abre el chat interno después de haber confirmado
- **THEN** la tarjeta muestra «Confirmaste la cuadrilla» sin acciones.

#### Scenario: Error del servidor

- **WHEN** el servidor rechaza una acción por vigencia o pausa
- **THEN** la tarjeta muestra el motivo, conserva el motivo escrito y permite volver a intentar si corresponde.

### Requirement: Actualización del chat interno entre personas

Mientras el chat interno espere la respuesta del proveedor o la acción de otra persona, SHALL volver a consultarse periódicamente y mostrar las entradas nuevas sin recargar la página.

#### Scenario: Carla ve la respuesta de Rosa

- **WHEN** Carla tiene abierto el chat interno y Rosa responde por WhatsApp
- **THEN** en pocos segundos Carla ve la respuesta, el faltante y la propuesta sin recargar.

#### Scenario: Luis recibe la solicitud

- **WHEN** Luis tiene abierto el chat interno y Carla aprueba la propuesta desde otra sesión
- **THEN** en pocos segundos Luis ve la solicitud de conformidad con sus acciones sin recargar.
