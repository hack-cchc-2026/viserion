# Proposal

## Why

El caso cero ya define una bandeja de terreno y controles de administración, pero no una entrada común que adapte las vistas al usuario. Un backoffice mínimo permitirá ensayar esas tareas y revisar la experiencia antes de iterar su diseño.

## What Changes

- Crear portada autenticada con obra, identidad, cargo, navegación permitida y cierre de sesión.
- Mostrar a terreno la bandeja P-TAB y sus decisiones.
- Mostrar a administración historial P-TAB y controles de pausa, reanudación y reinicio.
- Dejar para después el tablero general completo y el ajuste final de UX/UI.

## Capabilities

### New Capabilities

- `case-zero-backoffice`: vistas y acciones del caso cero delimitadas por los permisos de sesión.

### Modified Capabilities

## Impact

- `packages/app-web` y `bandeja` consumen el acceso definido en `add-demo-role-login` y los servicios de S0, S1, S4 y S5.
- El plan de cuatro horas requiere conciliar esta entrada con el selector de cargos existente.
