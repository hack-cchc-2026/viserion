## Context

Ver [proposal.md](proposal.md) (Why y Evidencia). Estado actual relevante para implementar, verificado en `main` el 2026-12-20, después de archivar `monitor-partida-readiness` y `add-bounded-agent-tools`:

- **Sesiones:** `canSignIn` en [demo-sessions.ts](../../../packages/db/src/s0/demo-sessions.ts) admite `WEB_ROLES = ["admin", "site_manager", "warehouse", "procurement", "subcontractor"]`. Las semillas de [demo-accounts.ts](../../../packages/db/src/s0/demo-accounts.ts) incluyen a Rosa (`ACT-PROV`) con `loginEnabled: false`, y así se mantiene en este cambio, y a Luis (`ACT-SUB-TB`) y Diego (`ACT-SUB-PIN`) habilitados. La semilla ya actualiza `loginEnabled` en bases existentes. `DemoAccount.role` dejó de ser único en [schema.prisma](../../../packages/db/prisma/schema.prisma).
- **Rutas por cargo:** `HOME_BY_ROLE` en [paths.ts](../../../packages/app-web/src/lib/auth/paths.ts) envía a `/chat` a todos los cargos internos y subcontratistas, y a `/admin` a administración. `resolveChatActor` en [api-guards.ts](../../../packages/app-web/src/lib/auth/api-guards.ts) admite esos mismos roles (`CHAT_ROLES`). `/chat` está protegido con `RoleGate` para esos roles.
- **Mensajes de otros cargos:** `POST /api/conversation/messages` envía a `saveMessage` ([save-message.ts](../../../packages/app-web/src/lib/chat/save-message.ts)) los mensajes de cargos distintos de `admin` y `site_manager`. Para Diego valida el aviso de llegada de pintura.
- **Conversación:** `construirConversacion({ db, workId, viewerActorId })` en [conversacion.ts](../../../packages/agent/src/orquestador/conversacion.ts) arma las entradas a partir de:
  - `InternalNotice` filtrado por `recipientId`;
  - eventos de `AuditEventRecord` (`consulta`, `mensaje_usuario`, `respuesta_agente`);
  - compromisos, propuestas y `DecisionEventRecord`.

  Salvo los avisos, no filtra por participante: todos los cargos internos ven el mismo chat. Las entradas siguen el contrato de [conversation.schemas.ts](../../../packages/app-web/src/lib/contracts/conversation.schemas.ts) (`message`, `shortage`, `proposal`, `plan_updated`).
- **Consulta al proveedor:** `prepararConsulta` en [consulta.ts](../../../packages/agent/src/consulta.ts) devuelve `mensaje: { toActorId, texto }`. `registrarDecision` ([persistencia.ts](../../../packages/agent/src/persistencia.ts)) guarda el evento `consultar_proveedor` en `AuditEventRecord`. Hoy ningún canal envía ese texto.
- **Variables de entorno:** `.env` está en `.gitignore`. `.env.example` declara `DATABASE_URL`, `ANTHROPIC_API_KEY` y `NEXT_PUBLIC_API_MOCKS`. No hay túnel ni despliegue configurado: el servidor de desarrollo corre en `localhost:4820`.
- **Respuesta del proveedor:** hoy la inyecta `respuestaGuionada` ([guion.ts](../../../packages/agent/src/orquestador/guion.ts)) dentro de `revisarObra` ([revisar.ts](../../../packages/agent/src/orquestador/revisar.ts)), tanto en el flujo fijo como en el de herramientas (`usarHerramientas: true`, activo en `/api/reviews`). La interpretación y validación ya existen en la herramienta `interpretar_respuesta_proveedor` ([catalogo.ts](../../../packages/agent/src/tools/catalogo.ts)).
- **Decisiones:**
  - `POST /api/proposals/[proposalId]/decision` llama a `decideProposal` ([proposal-decision.ts](../../../packages/agent/src/orquestador/proposal-decision.ts)), que rechaza con 403 todo rol distinto de `site_manager` y procesa `aprobar`, `corregir` y `rechazar` con `reviewProposal` y `persistProposalReview`.
  - La conformidad está en `respondToConformity` ([conformity.ts](../../../packages/engine/src/conformity.ts)), que valida que el actor sea el `subcontractor` dueño de la cuadrilla (`findAffectedCrew`) y que exista aprobación de terreno, y devuelve `aplicada`, `declinada` o `ya_aplicada`.
  - `persistConfirmedConformity` ([persist-conformity.ts](../../../packages/db/src/s4/persist-conformity.ts)) persiste solo `aplicada`.
  - `nextSimulatedInstant` (usado en `decideProposal`) y `siguienteInstante` ([foco.ts](../../../packages/agent/src/tools/foco.ts)) dan la hora del reloj simulado.
- **Solicitud a Luis:** `notificar_usuarios` con `kind: "solicitud_conformidad"` crea un `InternalNotice`, pero elige al destinatario con `obra.actors.find((a) => a.role === "subcontractor")`, el primer subcontratista de la obra. En la obra cargada podría ser Diego.
- **Interfaz:**
  - [ConversationEntryView.tsx](../../../packages/app-web/src/app/chat/_components/ConversationEntryView.tsx) ya dibuja la tarjeta de propuesta con acciones;
  - [use-conversation.ts](../../../packages/app-web/src/hooks/use-conversation.ts) consulta periódicamente solo mientras espera conformidad.

## Goals / Non-Goals

**Goals:**
- Recorrer el caso cero completo con personas reales hasta el plan v2: Ana y Carla en la aplicación, Rosa en su WhatsApp y Luis en el chat interno, sin guion ni conformidad inyectada.
- Reutilizar sin cambios las reglas deterministas (cálculo, alternativas, conformidad, persistencia S4) y cambiar solo la entrada, el canal y quién puede decidir.
- Que cada tarea deje pruebas automáticas sin red: el modelo falso `MockLanguageModelV4` vía [modelo-falso.ts](../../../packages/agent/src/modelo-falso.ts) y un `fetch` falso para Kapso. Al final, un ensayo con Kapso y el modelo reales.

**Non-Goals:**
- Inicio de sesión del proveedor o una vista para él en la aplicación.
- Plantillas de WhatsApp, multimedia o botones interactivos de WhatsApp.
- Nuevos modelos de Prisma o migraciones de datos.
- Cambiar la lógica de `S1`, `S3` o `S4` más allá de quién puede invocarla y desde dónde.
- Websockets o servidor de eventos.
- Elegir o configurar el túnel o el despliegue: es una tarea humana con autorización (tarea 1.3).

## Decisions

### 1. El agente es el intermediario entre WhatsApp y el chat interno
- **Decisión:**
  - Rosa conversa solo con el agente, por WhatsApp.
  - El agente envía la consulta, recibe la respuesta, la valida y la refleja en el chat interno como entrada con autor `ACT-PROV`.
  - Nadie del chat interno escribe a Rosa directamente.
- **Motivo:** una obra trabaja con muchos proveedores y no se les creará un usuario (decisión del equipo del 2026-12-20, enmienda de D5). Además, el proveedor no debe ver el plan interno (confidencialidad), todo pasa por `RN9`, `RN10` y `RN18` y queda en la auditoría, y se respeta la regla vigente de `demo-role-access`.
- **Alternativa descartada:** sesión de Rosa en una vista `/proveedor` (versión anterior de esta propuesta). Revertía la regla vigente y es menos realista que su canal habitual.
- **Alternativa descartada:** Telegram. Kapso no lo documenta, y el equipo eligió Kapso.

### 2. Cliente de Kapso con `fetch`, aislado en un módulo
- **Decisión:** el módulo nuevo `packages/agent/src/canales/kapso.ts` expone:
  - `enviarWhatsApp({ to, texto, fetch? })`: hace `POST https://api.kapso.ai/meta/whatsapp/v24.0/${KAPSO_PHONE_NUMBER_ID}/messages` con el encabezado `X-API-Key: ${KAPSO_API_KEY}` y el cuerpo `{ messaging_product: "whatsapp", to, type: "text", text: { body } }`. Devuelve `{ ok: true, messageId }` o `{ ok: false, motivo }` sin lanzar errores.
  - `verificarFirmaKapso(cuerpoCrudo, firma, secreto)`: calcula el HMAC-SHA256 en hexadecimal del cuerpo crudo con `node:crypto` y lo compara con `timingSafeEqual`.
  - `leerMensajeEntrante(payload)`: extrae `message.id`, `message.from` o `conversation.phone_number`, `message.text.body` y `message.timestamp`, sin suponer que todos los campos existen. Ignora tipos distintos de `text`.
  - `proveedorPorNumero(numero)`: compara con `KAPSO_PROVEEDOR_ACT_PROV`, normalizando a dígitos, y devuelve el `actorId` o `null`.
- **Motivo:** son pocas llamadas y no justifican una dependencia (`@kapso/whatsapp-cloud-api` existe, pero requeriría autorización). Inyectar `fetch` permite probar sin red.
- **Sin configuración** (falta alguna variable `KAPSO_*`), `enviarWhatsApp` devuelve `{ ok: false, motivo: "canal_no_configurado" }` y la revisión lo informa en el chat interno.

### 3. El envío ocurre después de registrar la consulta
- **Decisión:** donde hoy se registra `consultar_proveedor` (flujo fijo de `revisarObra` y herramienta `contactar_proveedores`), y solo si la decisión es `enviar` y el guion está apagado:
  1. se llama a `enviarWhatsApp` con el texto de `prepararConsulta`;
  2. se registra un evento `AuditEventRecord` `envio_whatsapp` con `outcome` `enviado` o `fallido`, el `messageId` de Kapso y `toActorId` en `evidenceJson`.

  La deduplicación de `RN9` ya impide un segundo envío en la misma revisión. Si el envío falla, la consulta queda registrada y el chat interno lo muestra; un reintento manual queda fuera de alcance.
- **Motivo:** la consulta es el hecho de negocio y el envío es su entrega; separarlos deja la traza clara.

### 4. Webhook con procedimiento fijo, sin el bucle libre de herramientas
- **Decisión:** la ruta nueva `POST /api/webhooks/kapso` (`packages/app-web/src/app/api/webhooks/kapso/route.ts`), pública pero firmada:
  1. lee el cuerpo crudo (`await request.text()`) y verifica `X-Webhook-Signature`. Si falla, responde 401 sin registrar nada;
  2. solo procesa `X-Webhook-Event: whatsapp.message.received`; los demás eventos responden 200 sin efectos;
  3. deduplica por `X-Idempotency-Key`, o por `message.id` si no viene, buscando un `AuditEventRecord` con ese `sourceRecordId`. Si existe, responde 200 sin efectos;
  4. identifica al proveedor por número. Si es desconocido, registra `mensaje_no_asignado` y responde 200;
  5. llama a `procesarRespuestaProveedor({ db, modelo, actorId, texto, messageId, enviar })`, nueva en `packages/agent/src/orquestador/`, que:
     - busca la consulta abierta más reciente para ese actor en la revisión vigente. Si no hay, responde a Rosa «No tengo consultas pendientes contigo» y registra el mensaje;
     - registra el `mensaje_usuario` de Rosa con la hora de `siguienteInstante` ([foco.ts](../../../packages/agent/src/tools/foco.ts)) y `toActorId: "agente"`;
     - ejecuta directamente la herramienta `interpretar_respuesta_proveedor` (`lineId` de la consulta, `rawMessage`, `messageId`, `receivedAt`);
     - si queda `confirmado`, ejecuta `evaluar_cuadrillas` y `redistribuir_carga`, igual que `evaluarYProponer` en `revisar.ts`, y envía a Rosa «Gracias, registré: 70 planchas el miércoles 16 y 50 el lunes 21»;
     - si queda `por_aclarar`, envía a Rosa el motivo y una pregunta concreta, y no recalcula;
     - si el modelo falla (`ErrorModelo`), no cambia nada y envía «No pude leer tu respuesta, ¿me la puedes reenviar?»;
  6. responde 200. Si la interpretación supera unos 8 s, responde 200 igual y termina el proceso sin bloquear la respuesta (`after()` de Next o equivalente), para cumplir el límite de 10 s de Kapso.
- **Motivo:** el texto del proveedor es entrada externa no confiable. Con un procedimiento fijo, Rosa no puede inducir al modelo a llamar otras herramientas: el modelo solo extrae tramos, y `validarCompromiso` decide.
- **Alternativa descartada:** pasar el texto al bucle de herramientas con un prompt restrictivo. Depende de que el modelo obedezca.
- **Mensajes de antes de un reinicio:** el mensaje se asocia a la consulta abierta de la revisión vigente. Si no hay consulta abierta porque la obra se reinició, no se aplica.

### 4b. El guion queda detrás de una opción explícita
- **Decisión:**
  - `revisarObra` recibe `respuestasGuionadas?: boolean` (por defecto `false`);
  - `/api/reviews` lo activa solo si `LEADWAY_RESPUESTAS_GUIONADAS=true`, y en ese caso no se envía nada por WhatsApp;
  - las pruebas existentes que dependen del guion pasan `true`, igual que `scripts/ensayo-api.ts`.
- **Motivo:** la prueba real necesita que el compromiso venga de Rosa. El guion sigue sirviendo para el ensayo automático y como plan B en vivo.

### 5. La conformidad entra por la misma ruta de decisiones
- **Decisión:** `decideProposal` deriva según `input.action`:
  - `aprobar`, `corregir` y `rechazar`: exige `site_manager`, sin cambios.
  - `confirmar_cuadrilla` y `declinar_cuadrilla`: exige rol `subcontractor`; busca la aprobación vigente (`DecisionEventRecord` `aprobar` de esa propuesta); llama a `respondToConformity` y persiste con `persistConfirmedConformity` (`aplicada`). Para `declinada`, una persistencia equivalente registra la decisión y deja la propuesta cerrada en la misma transacción. Si no existe, se agrega en `packages/db/src/s4/` siguiendo el patrón de `persistConfirmedConformity`.
  - `ya_aplicada` responde 409 sin efectos.
- `resolveChatActor` ya admite `subcontractor`; la protección por cargo y por dueño de la cuadrilla vive en `decideProposal` y en el motor.
- El destinatario de `solicitud_conformidad` en `notificar_usuarios` pasa a ser `findAffectedCrew(obra, propuesta).ownerActorId` (de `@reagenda/engine`), no el primer subcontratista.
- Al aprobar desde la ruta, si no existe ya, se emite la `solicitud_conformidad` en la misma operación, de modo que Luis la vea sin depender del modelo.
- `confirmar_propuesta`, `subcontractorConfirmation` y el modo `confirm` **no cambian**: la spec vigente [agent-tools](../../specs/agent-tools/spec.md) (escenario «Doble conformidad verificada») los exige. La aplicación no los usa para la conformidad de Luis, que entra por la ruta de decisiones con las mismas reglas del motor (`respondToConformity` y `persistConfirmedConformity`).
- **Alternativa descartada:** ruta separada `/api/conformity`. Duplicaría guardas y contratos ya cubiertos por `proposalDecisionRequestSchema`.

### 6. Tarjetas a partir de entradas del contrato, sin depender de streaming
- **Decisión:** las «opciones generadas» son entradas tipadas de la conversación que la interfaz dibuja como tarjeta. La tarjeta `proposal` existe y la nueva `conformity_request` se agrega:
  - campos: `proposalId`, frente propuesto, bloques con fecha y horario, estado (`pendiente`, `confirmada`, `declinada`, `vencida`) y `canAct`;
  - `canAct` lo calcula el servidor con la sesión y el estado de la propuesta.
- **Patrón del AI SDK:** coincide con *Generative User Interfaces* (resultado de herramienta → componente) y con *Chatbot Tool Usage*, pero con resultados ya persistidos en SQLite. Así la tarjeta se reconstruye tras un reinicio y funciona en todas las sesiones, no solo en la que generó la respuesta.
- **Respuesta progresiva (tarea P1, opcional):** solo si se autoriza instalar `@ai-sdk/react` en `packages/app-web`. El texto del agente en el chat interno usa `useChat` y `streamText(...).toUIMessageStreamResponse()`. Al terminar, el mensaje se persiste igual que hoy y la conversación se vuelve a leer desde el servidor. No cambia el contrato de las tarjetas.
- **Referencias revisadas:** documentación del AI SDK v7 incluida en `node_modules/ai/docs/04-ai-sdk-ui/` (`02-chatbot`, `03-chatbot-tool-usage`, `03-chatbot-message-persistence`, `04-generative-user-interfaces`) y las recetas indicadas por el equipo (*stream-text-with-chat-prompt*, *call-tools*).

### 7. Actualización periódica sin websockets
- **Decisión:** `useConversation` consulta cada 3 s cuando hay una consulta a proveedor sin respuesta o una propuesta en espera de conformidad. En los demás casos no consulta. React Query ya resuelve la consulta periódica (`refetchInterval`).
- **Alternativa descartada:** websockets o *server-sent events* propios, por costo y alcance.

### 8. Configuración, red y secretos
- **Variables nuevas en `.env`** (sus nombres van en `.env.example` sin valores):
  - `KAPSO_API_KEY`, `KAPSO_PHONE_NUMBER_ID` y `KAPSO_WEBHOOK_SECRET`;
  - `KAPSO_PROVEEDOR_ACT_PROV`, el número en formato internacional sin `+`;
  - `LEADWAY_RESPUESTAS_GUIONADAS`.
- **Tareas humanas, que el agente no ejecuta** (tarea 1.3):
  - crear la cuenta de Kapso en plan gratuito y activar el número de prueba desde el teléfono de quien hace de Rosa;
  - abrir la ventana de 24 h escribiendo primero al número;
  - exponer el *webhook* con un túnel o un despliegue;
  - registrar la URL del *webhook* con el evento `whatsapp.message.received` y copiar el secreto.

  Abrir el túnel o desplegar requiere autorización previa según `AGENTS.md`.
- **El agente nunca imprime ni guarda en el repositorio** claves, secretos ni el número de teléfono.

### 9. Datos sin modelo persistente y relación con contratos
| Dato | Persistencia en [schema.prisma](../../../packages/db/prisma/schema.prisma) | Validación en [v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) o contrato de conversación | Adaptación |
|---|---|---|---|
| Envío de la consulta por WhatsApp | `AuditEventRecord` (`category: "consulta"`, `action: "envio_whatsapp"`, `toActorId`, `channelMessageId` y `outcome` en `evidenceJson`) | `auditLogResponseSchema` (categoría `consulta`) | `toActorId`, `channelMessageId` y `outcome` no están en `evidenceSchema`: se leen solo en el servidor |
| Mensaje de Rosa | `AuditEventRecord` (`category: "control"`, `action: "mensaje_usuario"`, `actorId: "ACT-PROV"`, `sourceRecordId` = id de Kapso) y `DeliveryCommitmentRecord` si se acepta | `messageEntrySchema`, `deliveryCommitmentSchema` | Sin cambios de contrato |
| Respuesta del agente a Rosa | `AuditEventRecord` (`action: "respuesta_agente"`, `toActorId: "ACT-PROV"`) | `messageEntrySchema` | Se muestra en el chat interno como mensaje del agente |
| Mensaje de número desconocido | `AuditEventRecord` (`category: "control"`, `action: "mensaje_no_asignado"`), sin el número completo en `summary` | `auditLogResponseSchema` | Solo visible en la auditoría de administración |
| Solicitud de conformidad | `InternalNotice` (`kind: "solicitud_conformidad"`, `recipientId` = dueño de la cuadrilla) | Nueva entrada `conformity_request` en `conversation.schemas.ts` | Cambio de contrato de conversación, que se acuerda con Mike |
| Confirmación o declinación de Luis | `DecisionEventRecord` y, si se aplica, `Work.planVersion`, `WorkAssignment` y reservas de `InventoryRecord` | `decisionRecordSchema`, `proposalDecisionRequestSchema` | Sin cambios de contrato |

## Risks / Trade-offs

- **[El *webhook* no llega porque el servidor corre en localhost]** → Tarea humana 1.3 (túnel o despliegue). Sin ella, el plan B es `LEADWAY_RESPUESTAS_GUIONADAS=true`.
- **[Kapso o Meta rechazan el envío por la ventana de 24 h o por límites del modo de prueba]** → Rosa escribe primero al número antes de la demo; el fallo de envío se registra y se muestra; el plan B es el guion. La documentación no aclara si el modo de prueba aplica la ventana de 24 h, así que se verifica en la tarea 1.3.
- **[Rosa escribe algo malicioso o fuera de tema]** → Procedimiento fijo (decisión 4), `validarCompromiso`, registro de instrucciones ignoradas y escenarios de prueba.
- **[Alguien falsifica avisos al *webhook* público]** → Firma HMAC obligatoria con comparación de tiempo constante, deduplicación y proveedor identificado solo por el número configurado.
- **[Latencia del modelo frente al límite de 10 s de Kapso]** → Una sola llamada con `effort: "low"`. Si se acerca al límite, se responde 200 y se termina el proceso fuera de la respuesta.
- **[Datos enviados a terceros]** → Solo datos sintéticos y el número de un integrante del equipo, con su consentimiento. Se declara en la definición funcional.
- **[Alcance grande para el tiempo del evento]** → El grupo 3 (conformidad de Luis) entrega el plan v2 aunque el grupo de WhatsApp se atrase. La respuesta progresiva es P1.
- **[Cambios en código de otros dueños (Nico: S4 y herramientas; Mike: interfaz; Seba: chat compartido)]** → Cada tarea indica el dueño sugerido, deja comentarios «Revisión para <dueño>» y avisa en el commit.

## Migration Plan

1. Después de hacer pull: `pnpm install`, `pnpm db:push` y reiniciar el servidor. No hay migración de datos.
2. Sin variables `KAPSO_*`, la aplicación funciona igual que hoy con `LEADWAY_RESPUESTAS_GUIONADAS=true`. Sin esa variable, la revisión consulta a Rosa y el chat informa que el canal no está configurado.
3. Para volver atrás, basta con revertir los commits del cambio. No quedan datos incompatibles.
