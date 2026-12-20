# Proposal

## Why

Desde `monitor-partida-readiness` (archivado el 2026-12-20), Ana, Carla, Paula, Marta, Luis y Diego inician sesión y comparten el chat interno (`/chat`), pero la spec vigente [demo-role-access](../../specs/demo-role-access/spec.md) establece que el proveedor MUST NOT iniciar sesión. Por eso la respuesta de Rosa sale de un guion ([guion.ts](../../../packages/agent/src/orquestador/guion.ts)). Además, aunque Luis entra al chat, no puede dar su conformidad: la ruta de decisiones lo rechaza y el chat no le muestra ninguna acción. El flujo del caso cero (`P-TAB`) se detiene en «Esperando a Luis» y nunca llega al plan v2. El [plan del MVP](../../../docs/PLAN-MVP-CASO-CERO.md) (líneas 46, 72 y 173) prevé un «entorno controlado» para ambas intervenciones, pero ese entorno nunca se definió. El equipo pidió una prueba real: cada persona entra con su cuenta, el agente conversa con cada una y las opciones de decisión aparecen en el chat. Esto fortalece la demostración funcional verificable (30 %) y la prueba ciega de la [ficha de bases](../../../docs/investigacion/01-bases-y-estrategia.md).

**Evidencia observada en el repositorio (2026-12-20):**
- Commit `194581e`: `canSignIn` admite `admin`, `site_manager`, `warehouse`, `procurement` y `subcontractor` (`WEB_ROLES` en [demo-sessions.ts](../../../packages/db/src/s0/demo-sessions.ts)), y todas esas cuentas llegan a `/chat` ([paths.ts](../../../packages/app-web/src/lib/auth/paths.ts)). La cuenta de Rosa (`rosa@leadway.test`, `supplier`, `ACT-PROV`) existe con `loginEnabled: false` ([demo-accounts.ts](../../../packages/db/src/s0/demo-accounts.ts)). Luis (`ACT-SUB-TB`) y Diego (`ACT-SUB-PIN`) tienen cuentas separadas con el mismo rol.
- Los mensajes de cargos distintos de terreno y administración se guardan con `saveMessage` ([save-message.ts](../../../packages/app-web/src/lib/chat/save-message.ts)), sin pasar por el agente.
- El motor de conformidad ya exige que responda el subcontratista dueño de la cuadrilla afectada: `respondToConformity` ([conformity.ts](../../../packages/engine/src/conformity.ts)) responde 403 a cualquier otro actor. `persistConfirmedConformity` crea el plan v2 ([persist-conformity.ts](../../../packages/db/src/s4/persist-conformity.ts)).
- La ruta de decisiones solo acepta a la jefa de terreno: `decideProposal` ([proposal-decision.ts](../../../packages/agent/src/orquestador/proposal-decision.ts)) devuelve 403 a otros cargos.
- El chat ya muestra la propuesta como tarjeta con botones de decisión ([ConversationEntryView.tsx](../../../packages/app-web/src/app/chat/_components/ConversationEntryView.tsx)) y consulta periódicamente mientras espera la conformidad ([use-conversation.ts](../../../packages/app-web/src/hooks/use-conversation.ts)).
- El contrato de decisiones ya incluye `confirmar_cuadrilla` y `declinar_cuadrilla` ([v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts)).

**Hipótesis [R]:** si Rosa tiene su propia conversación con el agente y Luis puede responder desde el chat interno, el flujo completo (aviso, consulta, respuesta inédita de Rosa, faltante, propuesta, corrección, aprobación, conformidad de Luis y plan v2) se recorre con cuatro personas conectadas, sin guion ni simulación de actor. Aún no está probado en vivo.

## What Changes

- **Sesión de Rosa (requiere acuerdo con Sebastián):** se habilita el inicio de sesión del proveedor (`supplier`) en una vista propia (`/proveedor`), limitada a su conversación con el agente. Esto revierte la regla vigente «El proveedor MUST NOT iniciar sesión» de `demo-role-access`. Si el equipo no lo acuerda, los grupos 1, 2 y 4 de `tasks.md` no se implementan, la respuesta de Rosa sigue representada por el equipo y el resto del cambio (conformidad de Luis y plan v2) se mantiene.
- **Conversación del proveedor, con el agente como intermediario:**
  - Rosa ve solo las consultas dirigidas a ella y sus respuestas; nunca el chat interno.
  - Los cargos internos siguen compartiendo el chat de la obra (decisión de `monitor-partida-readiness`).
  - Rosa no escribe al chat interno ni recibe mensajes de personas: el agente lleva la consulta a su conversación y su respuesta al chat interno.
- **Respuesta de Rosa en vivo:**
  - Rosa responde con texto libre en su conversación. El servidor lo interpreta con el modelo, lo valida con las reglas deterministas (`RN9`, `RN10`) y recalcula el faltante y la propuesta.
  - Si la respuesta es ambigua, el agente le pide aclarar a Rosa en su propia conversación.
  - El guion de Rosa queda solo como opción para pruebas y ensayos automáticos.
- **Conformidad de Luis en vivo:** tras la aprobación de Carla, Luis ve en el chat interno una tarjeta con «Confirmar cuadrilla» y «No puedo». La confirmación crea el plan v2 y la declinación lo deja sin cambios. Se elimina la conformidad simulada.
- **Opciones generadas en el chat:** los resultados de las herramientas del agente se muestran como tarjetas con acciones. Cada botón llama a una ruta del servidor que comprueba sesión, cargo, vigencia y pausa: la IA muestra las opciones pero nunca decide.
- **Actualización entre personas:** cada vista vuelve a consultar su conversación cada pocos segundos mientras espera la acción de otra persona. Todo se guarda en SQLite y se reconstruye tras un reinicio.
- **Respuesta progresiva (P1, opcional):** el texto del agente puede aparecer mientras se genera, usando `useChat` y `streamText` del AI SDK. Requiere autorizar la dependencia nueva `@ai-sdk/react`; sin esa autorización, el cambio se entrega completo sin respuesta progresiva.
- **Exclusiones:**
  - chat libre entre personas;
  - WhatsApp, correo u otros canales externos;
  - cambios en el acceso de Marta, Paula, Luis o Diego, que ya existe;
  - websockets;
  - partidas distintas de `P-TAB`;
  - cambios en el cálculo del faltante, en la búsqueda de alternativas o en `schema.prisma` (salvo lo indicado en Impacto).

## Capabilities

### New Capabilities

- `participant-conversations`: conversación del proveedor separada del chat interno, con el agente como intermediario: quién ve qué, traslado de consultas y respuestas, respuesta en vivo del proveedor, actualización periódica, persistencia y reconstrucción.
- `conversation-actions`: tarjetas de acción generadas a partir de los resultados del agente (propuesta para terreno y solicitud de conformidad para el subcontratista), con compuertas de servidor por sesión, cargo, vigencia, pausa y repetición.

### Modified Capabilities

- `demo-role-access`: el proveedor (Rosa) pasa a iniciar sesión en una vista propia restringida a su conversación, en lugar de quedar excluido. Requiere acuerdo con Sebastián, autor de la regla vigente.

## Impact

- **Código:**
  - `packages/db/src/s0` (cuenta y sesión de Rosa);
  - `packages/agent/src/orquestador` (conversación por participante, procesamiento de la respuesta del proveedor, decisión de conformidad);
  - `packages/agent/src/tools` (destino de `contactar_proveedores` y `notificar_usuarios`; se retira `subcontractorConfirmation`);
  - `packages/app-web/src/lib/auth` (rutas por cargo y guardas);
  - `packages/app-web/src/app/api` (`conversation`, `conversation/messages`, `proposals/[proposalId]/decision`);
  - `packages/app-web/src/app` (vista `/proveedor` y tarjeta de conformidad en `/chat`).
- **Contratos:**
  - [conversation.schemas.ts](../../../packages/app-web/src/lib/contracts/conversation.schemas.ts) agrega el tipo de entrada `conformity_request`;
  - [v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) no cambia.
  - La persistencia usa [schema.prisma](../../../packages/db/prisma/schema.prisma) sin modelos nuevos: `DemoAccount.loginEnabled`, `AuditEventRecord` para los mensajes, `InternalNotice`, `DeliveryCommitmentRecord`, `AlternativeProposalRecord` y `DecisionEventRecord`.
- **Cambios relacionados:**
  - reemplaza la conformidad inyectada de [add-bounded-agent-tools](../add-bounded-agent-tools/design.md) (decisión 2);
  - ejecuta en vivo los pasos 3 y 6 del caso cero descritos en [coordinate-material-shortage](../coordinate-material-shortage/proposal.md);
  - modifica [demo-role-access](../../specs/demo-role-access/spec.md), sincronizada por `monitor-partida-readiness`;
  - no cambia [case-zero-backoffice](../../specs/case-zero-backoffice/spec.md).
- **Dependencias:** ninguna obligatoria. `@ai-sdk/react` solo para la tarea opcional de respuesta progresiva, con autorización previa.
- **Simulaciones que quedan declaradas:**
  - datos sintéticos de la obra;
  - reloj simulado;
  - Rosa responde dentro de la app en lugar de su canal real.
