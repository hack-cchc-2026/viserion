# Case zero backoffice

## Purpose

Da a administración y terreno una entrada sencilla a las tareas del caso cero según los permisos de su sesión.

## Requirements

### Requirement: Selección de obra

Con una sola obra autorizada y disponible, la aplicación SHALL abrir directamente su panel después de iniciar sesión, sin pasar por el selector. Con dos o más, el selector SHALL mostrar únicamente las obras autorizadas por la sesión y requerir una selección explícita antes de abrir el panel. El servidor SHALL validar la obra solicitada antes de mostrar sus datos.

#### Scenario: Obra autorizada

- **WHEN** Ana o Carla inicia sesión y la obra del caso cero es su única obra disponible
- **THEN** la aplicación abre el panel de esa obra sin mostrar el selector, y el panel no ofrece volver a la lista de obras.

#### Scenario: Varias obras autorizadas

- **WHEN** una sesión tiene dos o más obras autorizadas y disponibles
- **THEN** el selector las muestra y abre el panel solo después de que la persona elige una.

#### Scenario: Obra ajena o no disponible

- **WHEN** se solicita una obra ajena o la obra autorizada no está disponible
- **THEN** la aplicación informa la denegación o el estado vacío correspondiente sin abrir el panel ni devolver datos de obra.

### Requirement: Entrada y navegación

El panel SHALL mostrar la identidad y obra activas y solo las vistas autorizadas por la sesión. Si un cargo tiene acceso a más de una vista, el panel SHALL ofrecer un acceso a cada una y cada vista SHALL enlazar a las demás.

#### Scenario: Navegación de cada rol

- **WHEN** Ana y Carla abren la obra autorizada con sus respectivas sesiones
- **THEN** Ana encuentra historial y controles y también el chat, y Carla encuentra su bandeja y propuestas.

#### Scenario: Administración entre historial y chat

- **WHEN** Ana está en el historial y controles, o en el chat
- **THEN** el encabezado le ofrece ir a la otra vista sin pasar por el panel de la obra.

#### Scenario: Vista ajena

- **WHEN** Carla abre directamente un enlace administrativo o una persona vuelve después de cerrar sesión
- **THEN** se deniega el acceso sin datos o se pide iniciar sesión, respectivamente.

### Requirement: Bandeja de terreno

El panel SHALL mostrar a terreno alertas, conversación propia y propuestas P-TAB, con acciones permitidas por el estado vigente.

#### Scenario: Aprobar propuesta

- **WHEN** Carla aprueba una propuesta vigente
- **THEN** ve la espera de conformidad de la empresa y el plan conserva su versión.

#### Scenario: Propuesta vencida

- **WHEN** la propuesta no existe o vence antes de actuar
- **THEN** la interfaz muestra el estado informado por el servidor y no aplica la decisión obsoleta.

### Requirement: Historial y controles administrativos

El panel SHALL mostrar a administración el historial P-TAB, el estado del agente y sus controles permitidos.

#### Scenario: Pausa confirmada

- **WHEN** Ana pausa el agente
- **THEN** se muestra el estado confirmado y el historial atribuye la acción a Ana.

#### Scenario: Acción rechazada

- **WHEN** el servidor rechaza una operación administrativa
- **THEN** se informa el resultado y se conserva el último estado confirmado.
