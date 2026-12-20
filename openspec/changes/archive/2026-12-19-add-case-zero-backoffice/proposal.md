# Proposal

## Why

El caso cero ya define una bandeja de terreno y controles de administración, pero no una entrada común que adapte las vistas al usuario. Un backoffice mínimo permitirá ensayar esas tareas y revisar la experiencia antes de iterar su diseño.

## What Changes

- Crear un selector autenticado que muestre la obra autorizada de la demo y requiera elegirla para abrir el panel. En el panel, mostrar obra, identidad, cargo, navegación permitida y cierre de sesión.
- Mostrar a terreno la bandeja P-TAB y sus decisiones.
- Mostrar a administración historial P-TAB y controles de pausa, reanudación y reinicio.
- Dejar para después el tablero general completo y el ajuste final de UX/UI.

## Capabilities

### New Capabilities

- `case-zero-backoffice`: vistas y acciones del caso cero delimitadas por los permisos de sesión.

### Modified Capabilities

## Impact

- `packages/app-web` y `bandeja` consumen el acceso definido en [add-demo-role-login](../2026-12-19-add-demo-role-login/proposal.md) y los servicios de S0, S1, S4 y S5.
- El recorrido de entrada del [plan de cuatro horas](../../../../docs/PLAN-MVP-CASO-CERO.md) pasa por el formulario de acceso y la selección de obra. El rol viene de la sesión.
