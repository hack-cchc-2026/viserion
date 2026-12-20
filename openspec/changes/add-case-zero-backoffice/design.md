# Design

## Context

`packages/app-web` tiene una portada pública y tokens de diseño. Las vistas previstas para el caso están en las tareas `1.4`, `3.2b–3.3b` y `4.1b–4.2b` del [plan](../../../docs/PLAN-MVP-CASO-CERO.md#tasks). El panel depende de la sesión de [add-demo-role-login](../add-demo-role-login/design.md).

## Goals / Non-Goals

**Goals:**

- Que terreno encuentre y resuelva una propuesta y administración acceda al historial y controles.
- Mostrar cambios confirmados por los servicios responsables.

**Non-Goals:**

- CRUD de usuarios u obras, tablero general y módulos nuevos de negocio.
- Definición final de UX/UI.

## Decisions

- Tras iniciar sesión, mostrar "Selecciona una obra" con el nombre de la obra autorizada y una acción explícita "Abrir obra", incluso si hay una sola opción. El servidor obtiene la obra desde la sesión y valida que la selección corresponda a una obra disponible. Mostrar carga, estado vacío o error según el resultado.
- Abrir el panel con cargo, obra y cierre. Construir navegación desde permisos resueltos por servidor y proteger también el acceso directo a rutas.
- La primera versión del selector reutiliza el isotipo y la tipografía de la [guía de diseño](../../../design/README.md), los roles de [`tema.css`](../../../packages/app-web/src/styles/tema.css) y los valores de [`tokens.css`](../../../packages/app-web/src/styles/tokens.css). Mantener visible el foco y comprobar teclado, pantalla pequeña y ambos temas.
- Terreno consume alertas de S1, conversación propia, propuestas y decisiones de S4. «Revisar ahora» dispara la revisión simulada.
- Administración consume historial de S5 y estado del agente. Pausa y reanudación usan S5. Reinicio usa S0 y solicita confirmación.
- Al cambiar de sesión descartar datos visibles de la anterior. Representar carga, vacío, denegación y error. Reutilizar tokens de `packages/app-web/src/styles/tokens.css`.

## Risks / Trade-offs

- S1, S4 y S5 pueden estar en desarrollo. Aceptar integración cuando las acciones del panel lleguen a sus servicios reales y reflejen sus resultados.
- La propuesta puede vencer mientras se muestra. El servidor revalida revisión y estado al actuar y la interfaz muestra su respuesta.

## Open Questions

- Orden visual de alerta, conversación y propuesta en pantalla pequeña, ajustable tras el ensayo.
