# Proposal

## Why

Desde `monitor-partida-readiness` (archivado el 2026-12-20), Ana, Carla, Paula, Marta, Luis y Diego inician sesión y comparten el chat interno (`/chat`), y la spec vigente [demo-role-access](../../specs/demo-role-access/spec.md) establece que el proveedor MUST NOT iniciar sesión. Por eso hoy la respuesta de Rosa sale de un guion ([guion.ts](../../../packages/agent/src/orquestador/guion.ts)).

Además, aunque Luis entra al chat, no puede dar su conformidad: la ruta de decisiones lo rechaza y el chat no le muestra ninguna acción. El flujo del caso cero (`P-TAB`) se detiene en «Esperando a Luis» y nunca llega al plan v2. El [plan del MVP](../../../docs/PLAN-MVP-CASO-CERO.md) (líneas 46, 72 y 173) prevé un «entorno controlado» para ambas intervenciones, pero ese entorno nunca se definió.

El equipo pidió una prueba real: cada persona participa desde su canal, el agente conversa con cada una y las opciones de decisión aparecen en el chat. El equipo decidió el 2026-12-20 que el proveedor responda por **WhatsApp mediante [Kapso](https://kapso.com)**: una obra trabaja con muchos proveedores y no se les creará un usuario en la aplicación. Así Rosa no necesita sesión y la regla vigente de `demo-role-access` se mantiene. Esta decisión **enmienda D5** de la [definición funcional](../../../docs/DEFINICION-FUNCIONAL.md) («bandejas internas por rol y una interfaz de chat propia»): el chat propio sigue siendo el canal de los cargos internos y los subcontratistas, y el proveedor externo usa WhatsApp. Esto fortalece la demostración funcional verificable (30 %) y la prueba ciega de la [ficha de bases](../../../docs/investigacion/01-bases-y-estrategia.md).

**Evidencia observada en el repositorio (2026-12-20):**
- `canSignIn` admite `admin`, `site_manager`, `warehouse`, `procurement` y `subcontractor` (`WEB_ROLES` en [demo-sessions.ts](../../../packages/db/src/s0/demo-sessions.ts)), y esas cuentas llegan a `/chat` ([paths.ts](../../../packages/app-web/src/lib/auth/paths.ts)). Rosa (`supplier`, `ACT-PROV`) no tiene acceso web y así sigue.
- La consulta al proveedor ya se arma con su texto y destinatario (`prepararConsulta` → `mensaje: { toActorId, texto }` en [consulta.ts](../../../packages/agent/src/consulta.ts)), pero no se envía a ningún canal: solo se registra.
- La interpretación y validación de la respuesta del proveedor ya existen (`interpretar_respuesta_proveedor` en [catalogo.ts](../../../packages/agent/src/tools/catalogo.ts), `validarCompromiso` en [validar.ts](../../../packages/agent/src/validar.ts)).
- El motor de conformidad ya exige que responda el subcontratista dueño de la cuadrilla afectada: `respondToConformity` ([conformity.ts](../../../packages/engine/src/conformity.ts)) responde 403 a cualquier otro actor. `persistConfirmedConformity` crea el plan v2 ([persist-conformity.ts](../../../packages/db/src/s4/persist-conformity.ts)).
- La ruta de decisiones solo acepta a la jefa de terreno: `decideProposal` ([proposal-decision.ts](../../../packages/agent/src/orquestador/proposal-decision.ts)) devuelve 403 a otros cargos.
- El chat ya muestra la propuesta como tarjeta con botones de decisión ([ConversationEntryView.tsx](../../../packages/app-web/src/app/chat/_components/ConversationEntryView.tsx)) y consulta periódicamente mientras espera la conformidad ([use-conversation.ts](../../../packages/app-web/src/hooks/use-conversation.ts)).
- El contrato de decisiones ya incluye `confirmar_cuadrilla` y `declinar_cuadrilla` ([v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts)).

**Evidencia externa (documentación de Kapso, consultada el 2026-12-20):**
- Kapso es «WhatsApp for developers». No documenta Telegram.
- **Envío:** `POST https://api.kapso.ai/meta/whatsapp/v24.0/{phone_number_id}/messages` con el encabezado `X-API-Key`.
- **Recepción:** *webhook* con el evento `whatsapp.message.received`.
  - Firma `X-Webhook-Signature`: HMAC-SHA256 en hexadecimal del cuerpo crudo.
  - Deduplicación con `X-Idempotency-Key`.
  - Hay que responder 200 en menos de 10 s.
- **Plan gratuito:** incluye un modo de prueba (2.000 mensajes al mes).
- **Mensajes libres:** requieren una ventana de 24 h abierta por la persona; fuera de ella hay que usar plantillas aprobadas.
- Fuentes: [kapso.com](https://kapso.com), [precios](https://kapso.com/pricing), [envío de texto](https://docs.kapso.ai/docs/whatsapp/send-messages/text.md), [webhooks](https://docs.kapso.ai/docs/platform/webhooks/overview.md), [seguridad](https://docs.kapso.ai/docs/platform/webhooks/security.md) y [eventos](https://docs.kapso.ai/docs/platform/webhooks/message-events.md).

**Hipótesis [R]:** si la consulta llega al WhatsApp de Rosa, su respuesta vuelve por Kapso y Luis puede responder desde el chat interno, el flujo completo se recorre con personas reales, sin guion ni simulación de actor. El flujo va del aviso a la consulta, la respuesta inédita de Rosa, el faltante, la propuesta, la corrección, la aprobación, la conformidad de Luis y el plan v2. Aún no está probado en vivo.

## What Changes

- **Consulta al proveedor por WhatsApp:**
  - cuando el agente consulta a Rosa, el servidor envía el texto de la consulta a su número de WhatsApp mediante la API de Kapso;
  - el chat interno muestra que la consulta se envió, o que falló el envío;
  - sigue habiendo una consulta por línea y revisión (`RN9`), y no se envía nada si el agente está en pausa (`RN18`).
- **Respuesta del proveedor por WhatsApp:**
  - una ruta nueva recibe el *webhook* de Kapso, verifica la firma, descarta repeticiones e identifica al proveedor por su número;
  - el texto pasa por un procedimiento fijo: interpretar con el modelo, validar con las reglas deterministas (`RN10`), registrar el compromiso y recalcular el faltante y la propuesta;
  - Rosa recibe por WhatsApp la confirmación de lo registrado o un pedido de aclaración;
  - el texto del proveedor nunca ejecuta decisiones.
- **Guion como respaldo:** la respuesta guionada de Rosa queda solo detrás de `LEADWAY_RESPUESTAS_GUIONADAS=true`, para pruebas automáticas y como plan B en la demo si Kapso no está disponible.
- **Conformidad de Luis en vivo:** tras la aprobación de Carla, Luis ve en el chat interno una tarjeta con «Confirmar cuadrilla» y «No puedo». La confirmación crea el plan v2 y la declinación lo deja sin cambios. Se elimina la conformidad simulada.
- **Opciones generadas en el chat:** los resultados de las herramientas del agente se muestran como tarjetas con acciones. Cada botón llama a una ruta del servidor que comprueba sesión, cargo, vigencia y pausa: la IA muestra las opciones pero nunca decide.
- **Actualización entre personas:** el chat interno vuelve a consultarse cada pocos segundos mientras espera la respuesta de Rosa o la acción de Luis. Todo se guarda en SQLite y se reconstruye tras un reinicio.
- **Respuesta progresiva (P1, opcional):** el texto del agente puede aparecer mientras se genera, con `useChat` y `streamText` del AI SDK. Requiere autorizar la dependencia nueva `@ai-sdk/react`.
- **Exclusiones:**
  - inicio de sesión del proveedor en la aplicación;
  - Telegram, correo u otros canales;
  - plantillas de WhatsApp aprobadas por Meta (la demo opera dentro de la ventana de 24 h abierta por Rosa);
  - mensajes multimedia, notas de voz o botones interactivos de WhatsApp;
  - cambios en el acceso de los demás cargos;
  - websockets;
  - partidas distintas de `P-TAB`;
  - cambios en el cálculo del faltante, en la búsqueda de alternativas o en `schema.prisma`.

## Capabilities

### New Capabilities

- `supplier-messaging`: comunicación del agente con el proveedor por WhatsApp mediante Kapso. Cubre el envío de la consulta, la recepción verificada de la respuesta, la interpretación con procedimiento fijo, la aclaración, el reflejo en el chat interno, la persistencia y la reconstrucción.
- `conversation-actions`: tarjetas de acción generadas a partir de los resultados del agente (propuesta para terreno y solicitud de conformidad para el subcontratista). Las acciones pasan por compuertas de servidor por sesión, cargo, vigencia, pausa y repetición, y el chat interno se actualiza entre personas.

### Modified Capabilities

Ninguna. `demo-role-access` no cambia: el proveedor sigue sin iniciar sesión.

## Impact

- **Código:**
  - `packages/agent/src/canales/` (nuevo: cliente de Kapso con `fetch` y verificación de firma);
  - `packages/agent/src/orquestador` (envío de la consulta, procesamiento de la respuesta del proveedor, decisión de conformidad, conversación);
  - `packages/agent/src/tools` (destino de `solicitud_conformidad` en `notificar_usuarios`);
  - `packages/app-web/src/app/api` (nueva ruta `webhooks/kapso`, `proposals/[proposalId]/decision`, `reviews`);
  - `packages/app-web/src/app/chat` (tarjeta de conformidad).
- **Contratos:**
  - [conversation.schemas.ts](../../../packages/app-web/src/lib/contracts/conversation.schemas.ts) agrega la entrada `conformity_request`;
  - [v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) no cambia.
  - La persistencia usa [schema.prisma](../../../packages/db/prisma/schema.prisma) sin modelos nuevos: `AuditEventRecord` para mensajes y entregas, `DeliveryCommitmentRecord`, `InternalNotice`, `AlternativeProposalRecord` y `DecisionEventRecord`.
- **Configuración (`.env`, nunca en el repositorio):** `KAPSO_API_KEY`, `KAPSO_PHONE_NUMBER_ID`, `KAPSO_WEBHOOK_SECRET`, `KAPSO_PROVEEDOR_ACT_PROV` (número de WhatsApp de quien representa a Rosa) y `LEADWAY_RESPUESTAS_GUIONADAS`. Los nombres se agregan a `.env.example` sin valores.
- **Servicios externos y red:**
  - Kapso, y Meta a través de Kapso, reciben el texto de las consultas y respuestas (datos sintéticos de la obra) y el número de quien hace de Rosa;
  - el *webhook* necesita una dirección pública: un túnel (ngrok o Cloudflare) o un despliegue.

  Ambos requieren autorización previa del equipo según [AGENTS.md](../../../AGENTS.md).
- **Dependencias:** ninguna obligatoria. Kapso se llama con `fetch`. `@ai-sdk/react` solo para la tarea opcional de respuesta progresiva, con autorización previa.
- **Cambios relacionados:**
  - convive con la spec vigente [agent-tools](../../specs/agent-tools/spec.md): `confirmar_propuesta` no cambia, y la conformidad de Luis entra por la ruta de decisiones con las mismas compuertas;
  - ejecuta en vivo los pasos 3 y 6 del caso cero descritos en [coordinate-material-shortage](../coordinate-material-shortage/proposal.md);
  - respeta [demo-role-access](../../specs/demo-role-access/spec.md) y no cambia [case-zero-backoffice](../../specs/case-zero-backoffice/spec.md).
- **Simulaciones que quedan declaradas:** datos sintéticos de la obra, reloj simulado y una persona del equipo que representa a Rosa desde su teléfono.
