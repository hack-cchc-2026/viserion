# Design

## Context

`packages/app-web` tiene una portada pública y tokens de diseño. Las vistas previstas para el caso están en las tareas `1.4`, `3.2b–3.3b` y `4.1b–4.2b` del [plan](../../../../docs/PLAN-MVP-CASO-CERO.md#tasks). El panel depende de la sesión de [add-demo-role-login](../2026-12-19-add-demo-role-login/design.md).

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
- La primera versión del selector reutiliza el isotipo y la tipografía de la [guía de diseño](../../../../design/README.md), los roles de [`tema.css`](../../../../packages/app-web/src/styles/tema.css) y los valores de [`tokens.css`](../../../../packages/app-web/src/styles/tokens.css). Mantener visible el foco y comprobar teclado, pantalla pequeña y ambos temas.
- Terreno consume alertas de S1, conversación propia, propuestas y decisiones de S4. «Revisar ahora» dispara la revisión simulada.
- Administración consume historial de S5 y estado del agente. Pausa y reanudación usan S5. Reinicio usa S0 y solicita confirmación.
- Al cambiar de sesión descartar datos visibles de la anterior. Representar carga, vacío, denegación y error. Reutilizar tokens de `packages/app-web/src/styles/tokens.css`.
- Recorrido de entrada: el acceso lleva siempre a `/obras`. "Abrir obra" abre `/obras/[workId]`, que muestra el estado de las partidas con los compromisos vigentes y un botón hacia la vista del cargo (`/chat` para terreno, `/admin` para administración). Una obra ajena muestra el aviso de acceso denegado y una obra sin datos devuelve al selector.
- Rutas del panel. Todas derivan actor y obra de la sesión, llaman a `packages/agent/src/orquestador` y validan su respuesta con los esquemas de `packages/app-web/src/lib/contracts`. La persistencia de referencia es [schema.prisma](../../../../packages/db/prisma/schema.prisma).
  - `GET /api/inbox` (terreno y administración): no tiene modelo persistente. Se arma al leer con las restricciones de S1, la propuesta actual de cada partida (`AlternativeProposalRecord`) y el estado de pausa (`Work.agentPaused`).
  - `POST /api/proposals/[proposalId]/decision` (solo terreno): valida con `proposal-decision.schemas.ts` y guarda con `persistProposalReview` de S4 (`packages/db/src/s4`), que escribe en una transacción `DecisionEventRecord`, el estado de `AlternativeProposalRecord`, la revisión de `Work`, la liberación del frente corregido en `WorkFront` y sus `WorkAssignment` candidatas, y un `AuditEventRecord`. Con pausa, propuesta cerrada o revisión distinta responde 409 y no cambia nada.
  - `GET /api/audit-log` (solo administración): adapta `auditLogResponseSchema` de [v1.1.schemas.ts](../../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) con `workName` y `actors` sobre `AuditEventRecord`. Se agrega la categoría `aviso` al contrato v1.1 porque el aviso de S1 por despacho sin confirmar ya la guarda.
  - `POST /api/agent/control` (solo administración): cambia `Work.agentPaused` y registra un evento `control` con el actor. Repetir el estado actual responde 409 sin evento.
- La aprobación de terreno deja la propuesta en `espera_conformidad` y el plan en su versión. La confirmación del subcontratista y la versión nueva del plan pertenecen a [coordinate-material-shortage](../../coordinate-material-shortage/design.md) y no se conectan aquí.
- Simulación explícita: los eventos que crea el panel usan la hora simulada de la obra, calculada como el último instante registrado más un minuto.

## Risks / Trade-offs

- S1, S4 y S5 pueden estar en desarrollo. Aceptar integración cuando las acciones del panel lleguen a sus servicios reales y reflejen sus resultados.
- La propuesta puede vencer mientras se muestra. El servidor revalida revisión y estado al actuar y la interfaz muestra su respuesta.
- Los mensajes libres del chat quedan fuera de este cambio: los atiende `POST /api/conversation/messages` de [add-bounded-agent-tools](../../add-bounded-agent-tools/design.md), que necesita el modelo configurado.
- Una decisión intentada durante la pausa responde 409 y no deja un evento de bloqueo en el historial.
- La bandeja muestra las restricciones de S1 tal como las entrega, sin reinterpretarlas.
- Los datos de prueba de `lib/api/mock` se conservan para trabajar sin base de datos; se activan todos juntos con `NEXT_PUBLIC_API_MOCKS`.

## Open Questions

- Orden visual de alerta, conversación y propuesta en pantalla pequeña, ajustable tras el ensayo.
