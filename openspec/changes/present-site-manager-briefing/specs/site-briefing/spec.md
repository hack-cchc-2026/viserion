# Spec Delta

## Purpose

Muestra al entrar a la obra un informe de Leadway: qué revisó, qué hizo por su cuenta, qué necesita de la persona y qué espera de otros. Si falta revisar, la revisión se ejecuta sola con sus pasos visibles. El agente informa y propone; la persona decide.

## ADDED Requirements

### Requirement: Revisión al entrar solo cuando falta

Cuando el jefe de terreno o administración abra la vista de su obra, el sistema SHALL ejecutar la revisión preventiva solo si no hay revisión terminada para la revisión actual, el agente no está en pausa (`RN18`) y no hay otra revisión de esa obra en curso. En otro caso SHALL mostrar el informe vigente sin llamar al modelo. Es la misma revisión de «Revisar ahora», con su deduplicación por revisión (`RN9`).

#### Scenario: Obra recién reiniciada

- **WHEN** Carla entra a la vista de la obra después de que Ana la reinició
- **THEN** Leadway revisa la obra, muestra sus pasos mientras trabaja y termina con el informe de esa revisión.

#### Scenario: Ya revisada a las 07:00

- **WHEN** Carla entra a la vista de la obra y la corrida diaria ya revisó la revisión actual
- **THEN** ve el informe de esa corrida con su hora, no se llama al modelo y se ofrece «Revisar de nuevo».

#### Scenario: Dos pestañas a la vez

- **WHEN** Carla abre la vista de la obra en dos pestañas al mismo tiempo y falta revisar
- **THEN** se ejecuta una sola revisión. La otra pestaña ve la misma revisión en curso o su informe, y no se duplican avisos ni consultas.

#### Scenario: Agente en pausa

- **WHEN** Carla entra a la vista de la obra con el agente en pausa
- **THEN** no se ejecuta ninguna revisión. El informe indica que Leadway está en pausa y no ofrece «Revisar de nuevo».

#### Scenario: Otro cargo

- **WHEN** Paula, Marta, Luis o Diego abren la vista de la obra
- **THEN** no se ejecuta ninguna revisión y ven el informe vigente sin acciones de decisión.

### Requirement: Pasos visibles mientras revisa

Mientras se ejecuta una revisión iniciada desde la vista de la obra, Leadway SHALL decir en primera persona el paso que la revisión realmente está dando, uno a la vez y en el orden en que ocurren, en lenguaje de obra. No SHALL usar códigos internos, nombres técnicos ni nombres de proveedores: dice «Consulto a los proveedores…». No SHALL mostrar pasos que no ocurrieron ni enviar al navegador resultados internos de las herramientas.

#### Scenario: Revisión con consulta al proveedor

- **WHEN** la revisión consulta a Rosa por la orden de compra sin despacho confirmado
- **THEN** Leadway dice «Consulto a los proveedores…» mientras ocurre, sin nombrar a Rosa.

#### Scenario: Revisión sin faltantes

- **WHEN** la revisión no encuentra faltantes que propongan otro frente
- **THEN** Leadway no dice que busca otro frente.

#### Scenario: Falla durante la revisión

- **WHEN** el modelo no responde durante la revisión
- **THEN** la vista muestra que no se pudo completar, no cambia el plan, conserva lo que ya estaba registrado y ofrece reintentar.

#### Scenario: Movimiento reducido

- **WHEN** el sistema de quien mira pide reducir el movimiento
- **THEN** los pasos y la mascota aparecen sin animación continua y el contenido es el mismo.

### Requirement: Contenido del informe

El informe SHALL construirse con lo registrado en el servidor y SHALL contener: una frase de Leadway con lo principal; la decisión pendiente de quien mira, si la hay; lo que espera de otros, en una línea; lo que hizo por su cuenta (avisos, consultas con su canal y resultado de envío, y propuestas), plegado; y la hora y origen de la revisión. No SHALL afirmar acciones que no estén registradas.

#### Scenario: Informe del caso cero tras la revisión

- **WHEN** termina la revisión del caso cero sin respuesta de Rosa
- **THEN** la frase indica cuántas partidas tienen faltante y que espera a los proveedores. Lo hecho por su cuenta incluye el aviso a abastecimiento por cerámica, el pedido de aviso de recepción a bodega y la consulta al proveedor de tabiques con su resultado de envío por WhatsApp. La línea de espera muestra la respuesta pendiente del proveedor de tabiques.

#### Scenario: Envío fallido al proveedor

- **WHEN** la consulta a Rosa quedó registrada pero el envío por WhatsApp falló
- **THEN** lo hecho por su cuenta indica que la consulta no llegó al proveedor, en vez de darla por enviada.

### Requirement: Reconstrucción del informe

El informe SHALL reconstruirse igual a partir de los mismos registros persistidos, sin depender de la sesión que ejecutó la revisión.

#### Scenario: Informe tras reiniciar la aplicación

- **WHEN** la aplicación se reinicia y Carla vuelve a la vista de la obra
- **THEN** ve el mismo informe, con la misma hora y el mismo origen, sin volver a revisar.

#### Scenario: Informe en otra sesión

- **WHEN** Ana abre la vista de la obra después de que Carla provocó la revisión al entrar
- **THEN** Ana ve el mismo contenido del informe, sin las acciones de terreno.

### Requirement: Decisiones desde el informe

Para el jefe de terreno, cada propuesta vigente SHALL ofrecer «Aprobar», «Corregir» y «Preguntar en el chat». Las dos primeras SHALL usar la ruta de decisiones del chat con sus mismas validaciones; la tercera SHALL llevar a la conversación sin registrar decisión. Para los demás cargos la propuesta SHALL mostrarse sin acciones.

#### Scenario: Carla aprueba desde el informe

- **WHEN** Carla aprueba la propuesta vigente desde el informe
- **THEN** la propuesta queda en espera de la conformidad de Luis, igual que si aprobara desde el chat, y el informe la mueve a «Esperando a otros».

#### Scenario: Decisión rechazada por el servidor

- **WHEN** Carla intenta aprobar una propuesta que ya no está vigente o con el agente en pausa
- **THEN** el informe muestra el motivo del servidor y no cambia el plan.

#### Scenario: Administración sin acción de terreno

- **WHEN** Ana mira el informe con una propuesta vigente
- **THEN** ve la propuesta y su estado, sin «Aprobar» ni «Corregir».

### Requirement: Actualización sin recargar

Mientras el informe espere a otros o haya una revisión en curso, la vista SHALL actualizarse sin que la persona recargue la página.

#### Scenario: Llega la conformidad de Luis

- **WHEN** Luis confirma su cuadrilla mientras Carla tiene abierta la vista de la obra
- **THEN** el informe de Carla muestra el plan actualizado sin que ella recargue la página.

### Requirement: Revisar de nuevo

El sistema SHALL ofrecer «Revisar de nuevo» al jefe de terreno y a administración cuando el agente no esté en pausa y no haya una revisión en curso. Al usarlo, SHALL ejecutar la revisión preventiva con sus pasos visibles y reemplazar el informe por el nuevo.

#### Scenario: Nueva revisión sin cambios

- **WHEN** Carla usa «Revisar de nuevo» y nada cambió desde la revisión anterior
- **THEN** la revisión termina sin duplicar avisos ni consultas, y el informe muestra la nueva hora.

#### Scenario: Revisión en curso

- **WHEN** ya hay una revisión de la obra en curso
- **THEN** «Revisar de nuevo» no está disponible hasta que termine.

### Requirement: Herramientas visibles del agente

Junto a la frase, Leadway SHALL mostrar los cinco grupos de herramientas con que trabaja: Compras, Bodega, Proveedores, Cuadrillas y Avisos. Mientras revisa, SHALL marcar como activo el grupo del paso en curso. Al terminar, SHALL marcar como usados solo los grupos que la revisión realmente usó. Cada fase y herramienta real SHALL corresponder a un solo grupo, y la pantalla no SHALL mostrar el nombre técnico de la herramienta.

#### Scenario: Revisión del caso cero sin respuesta del proveedor

- **WHEN** termina la primera revisión del caso cero
- **THEN** quedan marcados Compras, Bodega, Avisos y Proveedores, y Cuadrillas no, porque todavía no buscó otro frente.

#### Scenario: Revisión con la respuesta del proveedor

- **WHEN** la revisión interpreta la respuesta del proveedor y busca otro frente
- **THEN** Proveedores y Cuadrillas se activan en el orden en que ocurren y quedan marcados como usados.

#### Scenario: Lector de pantalla

- **WHEN** una persona usa lector de pantalla
- **THEN** cada grupo anuncia si se está usando ahora o si ya se usó, sin depender del color.

### Requirement: Estado del agente

La vista SHALL mostrar una etiqueta con el estado del agente, derivada del servidor:
- trabajando solo, mientras revisa;
- espera tu decisión, si hay una propuesta vigente para quien mira;
- esperando a otros, si espera al proveedor o al subcontratista;
- al día, sin pendientes;
- en pausa;
- revisión incompleta, si la última revisión falló.

La etiqueta no SHALL depender solo del color.

#### Scenario: Propuesta para Carla

- **WHEN** Carla abre la vista con una propuesta vigente
- **THEN** la etiqueta dice que el agente espera su decisión.

#### Scenario: Misma propuesta para Ana

- **WHEN** Ana abre la vista con esa misma propuesta
- **THEN** la etiqueta no le pide una decisión: indica que el agente espera al jefe de terreno.

#### Scenario: Agente pausado

- **WHEN** el agente está en pausa
- **THEN** la etiqueta dice en pausa y no se muestra una decisión con acciones.

### Requirement: Apartados Leadway y Partidas

La vista de la obra SHALL tener dos apartados: «Leadway», que se abre al entrar y ocupa la pantalla con el informe, y «Partidas», con el tablero de partidas actual sin cambiar su información. Cuando una partida cambió de estado o de faltante desde la última vez que la persona abrió «Partidas» en ese navegador, el apartado SHALL indicarlo con una marca que se quita al abrirlo. «Leadway» SHALL ofrecer un acceso a «Partidas» con el número de partidas con faltante.

#### Scenario: Entrada a la obra

- **WHEN** Carla entra a la vista de la obra
- **THEN** ve el apartado «Leadway» a pantalla completa, y el tablero de partidas no está a la vista.

#### Scenario: Cambio en una partida

- **WHEN** la respuesta del proveedor reduce el faltante de tabiques mientras Carla está en «Leadway»
- **THEN** «Partidas» muestra la marca de cambios, que desaparece cuando Carla lo abre.

#### Scenario: Sin cambios

- **WHEN** Carla vuelve a la obra y ninguna partida cambió desde la última vez que abrió «Partidas»
- **THEN** «Partidas» no muestra la marca.
