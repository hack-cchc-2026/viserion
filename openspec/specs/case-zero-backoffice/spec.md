# Case zero backoffice

## Purpose

Da a administración y terreno una entrada sencilla a las tareas del caso cero según los permisos de su sesión.

## Requirements

### Requirement: Selección de obra

El selector SHALL mostrar únicamente la obra autorizada por la sesión y requerir una selección explícita antes de abrir el panel. El servidor SHALL validar la obra solicitada antes de mostrar sus datos.

#### Scenario: Obra autorizada

- **WHEN** Ana o Carla inicia sesión y la obra del caso cero está disponible
- **THEN** el selector muestra esa obra como única opción y, al elegirla, abre el panel de su rol.

#### Scenario: Obra ajena o no disponible

- **WHEN** se solicita una obra ajena o la obra autorizada no está disponible
- **THEN** la aplicación informa la denegación o el estado vacío correspondiente sin abrir el panel ni devolver datos de obra.

### Requirement: Entrada y navegación

El panel SHALL mostrar la identidad y obra activas y solo las vistas autorizadas por la sesión.

#### Scenario: Navegación de cada rol

- **WHEN** Ana y Carla eligen la obra autorizada con sus respectivas sesiones
- **THEN** Ana encuentra historial y controles y Carla encuentra su bandeja y propuestas.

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
