# Spec Delta

## MODIFIED Requirements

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
