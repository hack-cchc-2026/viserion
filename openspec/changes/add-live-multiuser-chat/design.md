# Design

## Context

Ver [proposal.md](proposal.md) (Why y Evidencia). Estado actual relevante para implementar, verificado en `main` el 2026-12-20 (commit `194581e`, después de archivar `monitor-partida-readiness`):

- **Sesiones:** `canSignIn` en [demo-sessions.ts](../../../packages/db/src/s0/demo-sessions.ts) admite `WEB_ROLES = ["admin", "site_manager", "warehouse", "procurement", "subcontractor"]`. Las semillas de [demo-accounts.ts](../../../packages/db/src/s0/demo-accounts.ts) incluyen a Rosa (`ACT-PROV`, `demo-rosa-2026`) con `loginEnabled: false`, y a Luis (`ACT-SUB-TB`) y Diego (`ACT-SUB-PIN`) habilitados. La semilla ya actualiza `loginEnabled` en bases existentes. `DemoAccount.role` dejó de ser único en [schema.prisma](../../../packages/db/prisma/schema.prisma).
- **Rutas por cargo:** `HOME_BY_ROLE` en [paths.ts](../../../packages/app-web/src/lib/auth/paths.ts) envía a `/chat` a todos los cargos internos y subcontratistas, y a `/admin` a administración. `resolveChatActor` en [api-guards.ts](../../../packages/app-web/src/lib/auth/api-guards.ts) admite esos mismos roles (`CHAT_ROLES`). `/chat` está protegido con `RoleGate` para esos roles.
- **Mensajes de otros cargos:** `POST /api/conversation/messages` envía a `saveMessage` ([save-message.ts](../../../packages/app-web/src/lib/chat/save-message.ts)) los mensajes de cargos distintos de `admin` y `site_manager`. Para Diego valida el aviso de llegada de pintura.
- **Conversación:** `construirConversacion({ db, workId, viewerActorId })` en [conversacion.ts](../../../packages/agent/src/orquestador/conversacion.ts) arma las entradas a partir de:
  - `InternalNotice` filtrado por `recipientId`;
  - eventos de `AuditEventRecord` (`consulta`, `mensaje_usuario`, `respuesta_agente`);
  - compromisos, propuestas y `DecisionEventRecord`.

  Salvo los avisos, no filtra por participante: todos los cargos internos ven el mismo chat. Las entradas siguen el contrato de [conversation.schemas.ts](../../../packages/app-web/src/lib/contracts/conversation.schemas.ts) (`message`, `shortage`, `proposal`, `plan_updated`).
- **Consulta al proveedor:** `prepararConsulta` en [consulta.ts](../../../packages/agent/src/consulta.ts) devuelve `mensaje: { toActorId, texto }`. `registrarDecision` ([persistencia.ts](../../../packages/agent/src/persistencia.ts)) guarda el evento `consultar_proveedor` en `AuditEventRecord`.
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
- Recorrer el caso cero completo con sesiones reales de Ana, Carla, Rosa y Luis hasta el plan v2, sin guion ni conformidad inyectada.
- Reutilizar sin cambios las reglas deterministas (cálculo, alternativas, conformidad, persistencia S4) y cambiar solo la entrada, el destino y la visibilidad.
- Que cada tarea deje pruebas automáticas sin red (modelo falso `MockLanguageModelV4` vía [modelo-falso.ts](../../../packages/agent/src/modelo-falso.ts)) y un ensayo final con el modelo real.

**Non-Goals:**
- Nuevos modelos de Prisma o migraciones de datos.
- Cambiar la lógica de `S1`, `S3` o `S4` más allá de quién puede invocarla y desde dónde.
- Websockets o servidor de eventos.
- Diseño visual nuevo fuera de los componentes y tokens existentes.

## Decisions

### 1. El agente es el intermediario; no hay chat entre personas
- **Decisión:** cada participante conversa solo con el agente. El agente lleva la consulta de la obra a la conversación de Rosa y la solicitud de conformidad a la de Luis. La respuesta de Rosa y la acción de Luis vuelven a la conversación de la obra como entradas del agente o del propio participante.
- **Motivo:** el proveedor no debe ver el plan interno (confidencialidad), todo pasa por `RN9`, `RN10` y `RN18`, y queda en la auditoría.
- **Alternativa descartada:** salas compartidas entre personas. Exponen datos internos al proveedor y agregan moderación y permisos por sala.

### 2. Visibilidad calculada al leer, sin tabla de conversaciones
- **Decisión:** `construirConversacion` recibe el rol del lector (`viewerRole`) además de `viewerActorId`:
  - Cargos con acceso al chat interno: lo que muestra hoy, más las respuestas de Rosa traídas por el agente y la tarjeta de conformidad, con `canAct` solo para el dueño de la cuadrilla.
  - `supplier`:
    - eventos `consultar_proveedor` cuyo destinatario es su actor;
    - sus `mensaje_usuario`;
    - los compromisos donde `supplierId` es su actor, mostrando solo su texto original;
    - respuestas del agente dirigidas a su actor (confirmación o pedido de aclaración).
- **Motivo:** el chat interno compartido es una decisión vigente de `monitor-partida-readiness`. Solo el proveedor, que es externo, necesita una vista separada.
- **Destinatario de los mensajes:** todo evento nuevo de `AuditEventRecord` dirigido a una persona guarda `toActorId` dentro de `evidenceJson`. `evidenceSchema` de v1.1 no lo valida: es un campo adicional de persistencia, declarado aquí y sin cambio de contrato de intercambio. Si el evento `consultar_proveedor` actual no guarda el destinatario, se agrega al registrarlo; el destinatario es `mensaje.toActorId` de `prepararConsulta`.
- **Alternativa descartada:** un modelo `Conversation` o `Message` nuevo en Prisma. Duplicaría lo que ya registra `AuditEventRecord` y obligaría a migrar.

### 3. La respuesta del proveedor sigue un procedimiento fijo, sin el bucle libre de herramientas
- **Decisión:** `POST /api/conversation/messages` con sesión `supplier` no llama a `ejecutarAgenteConHerramientas`. Llama a una función nueva `procesarRespuestaProveedor({ db, modelo, actor, texto })` en `packages/agent/src/orquestador/`, que:
  1. busca la consulta abierta más reciente dirigida al actor en la revisión vigente; si no hay, responde 409;
  2. guarda el `mensaje_usuario` de Rosa con la hora de `siguienteInstante`;
  3. ejecuta directamente la herramienta `interpretar_respuesta_proveedor` (`lineId` de la consulta, `rawMessage` = texto, `messageId` = id del evento, `receivedAt` = hora del mensaje);
  4. si queda `confirmado`, ejecuta `evaluar_cuadrillas` y `redistribuir_carga`, igual que `evaluarYProponer` en `revisar.ts`, y responde a Rosa «Gracias, registré: …»;
  5. si queda `por_aclarar`, responde a Rosa con el motivo y una pregunta concreta, y no recalcula.
- **Motivo:** el texto del proveedor es entrada externa no confiable. Con un procedimiento fijo, Rosa no puede inducir al modelo a llamar otras herramientas. El modelo solo extrae tramos, y `validarCompromiso` decide.
- **Alternativa descartada:** pasar el texto de Rosa al bucle de herramientas con un prompt restrictivo. Depende de que el modelo obedezca.

### 4. El guion queda detrás de una opción explícita
- **Decisión:** `revisarObra` recibe `respuestasGuionadas?: boolean` (por defecto `false`). `/api/reviews` lo activa solo si `LEADWAY_RESPUESTAS_GUIONADAS=true`. Las pruebas existentes que dependen del guion pasan `respuestasGuionadas: true`. Con el guion apagado, la revisión consulta a Rosa y termina sin compromiso; el resto ocurre cuando ella responde.
- **Motivo:** la prueba real necesita que el compromiso venga de Rosa, y el ensayo automático y las pruebas actuales siguen funcionando.

### 5. La conformidad entra por la misma ruta de decisiones
- **Decisión:** `decideProposal` deriva según `input.action`:
  - `aprobar`, `corregir` y `rechazar`: exige `site_manager`, sin cambios.
  - `confirmar_cuadrilla` y `declinar_cuadrilla`: exige rol `subcontractor`; busca la aprobación vigente (`DecisionEventRecord` `aprobar` de esa propuesta); llama a `respondToConformity` y persiste con `persistConfirmedConformity` (`aplicada`). Para `declinada`, una persistencia equivalente registra la decisión y deja la propuesta cerrada en la misma transacción. Si no existe, se agrega en `packages/db/src/s4/` siguiendo el patrón de `persistConfirmedConformity`.
  - `ya_aplicada` responde 409 sin efectos.
- `resolveChatActor` ya admite `subcontractor`; la protección por cargo y por dueño de la cuadrilla vive en `decideProposal` y en el motor.
- El destinatario de `solicitud_conformidad` en `notificar_usuarios` pasa a ser `findAffectedCrew(obra, propuesta).ownerActorId` (de `@reagenda/engine`), no el primer subcontratista.
- Al aprobar desde la ruta, si no existe ya, se emite la `solicitud_conformidad` en la misma operación, de modo que Luis la vea sin depender del modelo.
- Se retira `subcontractorConfirmation` de `ContextoEjecucionAgente` y el modo `confirm` de `confirmar_propuesta`, que queda como herramienta que explica que la decisión se toma con las acciones de la tarjeta. Si retirarla rompe pruebas de `add-bounded-agent-tools`, se ajustan esas pruebas y se informa a Nico.
- **Alternativa descartada:** ruta separada `/api/conformity`. Duplicaría guardas y contratos ya cubiertos por `proposalDecisionRequestSchema`.

### 6. Tarjetas a partir de entradas del contrato, sin depender de streaming
- **Decisión:** las «opciones generadas» son entradas tipadas de la conversación que la interfaz dibuja como tarjeta. La tarjeta `proposal` existe y la nueva `conformity_request` se agrega:
  - campos: `proposalId`, frente propuesto, bloques con fecha y horario, estado (`pendiente`, `confirmada`, `declinada`, `vencida`) y `canAct`;
  - `canAct` lo calcula el servidor con la sesión y el estado de la propuesta.
- **Patrón del AI SDK:** coincide con *Generative User Interfaces* (resultado de herramienta → componente) y con *Chatbot Tool Usage*, pero con resultados ya persistidos en SQLite. Así la tarjeta se reconstruye tras un reinicio y funciona en todas las sesiones, no solo en la que generó la respuesta.
- **Respuesta progresiva (tarea P1, opcional):** solo si se autoriza instalar `@ai-sdk/react` en `packages/app-web`. El texto del agente en el chat de terreno usa `useChat` y `streamText(...).toUIMessageStreamResponse()`. Al terminar, el mensaje se persiste igual que hoy y la conversación se vuelve a leer desde el servidor. No cambia el contrato de las tarjetas.
- **Referencias revisadas:** documentación del AI SDK v7 incluida en `node_modules/ai/docs/04-ai-sdk-ui/` (`02-chatbot`, `03-chatbot-tool-usage`, `03-chatbot-message-persistence`, `04-generative-user-interfaces`) y las recetas indicadas por el equipo (*stream-text-with-chat-prompt*, *call-tools*).

### 7. Actualización periódica sin websockets
- **Decisión:** `useConversation` consulta cada 3 s cuando:
  - la vista es de `supplier` con una consulta abierta;
  - la vista es del chat interno y hay una consulta sin respuesta o una propuesta en espera de conformidad.

  En los demás casos no consulta. React Query ya resuelve la consulta periódica (`refetchInterval`).
- **Alternativa descartada:** websockets o *server-sent events* propios, por costo y alcance.

### 8. Vista de Rosa y tarjeta de Luis
- **Decisión:**
  - `HOME_BY_ROLE` agrega `supplier → /proveedor`. La ruta usa `RoleGate roles={["supplier"]}` y una pantalla de una sola columna que reutiliza `ChatLog`, `ChatMessage` y `MessageComposer`. El campo de mensaje solo se habilita si hay una consulta abierta.
  - `WEB_ROLES` agrega `supplier`, y `CHAT_ROLES` y el `RoleGate` de `/chat` no lo incluyen. `GET` y `POST` de conversación aceptan `supplier` solo para su propia conversación.
  - Luis sigue en `/chat`. La tarjeta `conformity_request` le muestra «Confirmar cuadrilla», con motivo opcional, y «No puedo», con motivo obligatorio.

  Se siguen las skills `construir-pantalla`, `usar-tokens-diseno` y `verificar-interfaz`.
- **Acuerdo requerido:** la spec vigente de `demo-role-access` (autor: Sebastián) prohíbe el inicio de sesión del proveedor. Implementar los grupos 1, 2 y 4 exige su acuerdo previo. Sin él, el agente implementa solo el grupo 3 y la documentación.

### 9. Datos sin modelo persistente y relación con contratos
| Dato | Persistencia en [schema.prisma](../../../packages/db/prisma/schema.prisma) | Validación en [v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) o contrato de conversación | Adaptación |
|---|---|---|---|
| Acceso de Rosa | `DemoAccount.loginEnabled = true` (la semilla ya actualiza bases existentes) | No aplica | Ninguna |
| Mensaje de Rosa y respuesta del agente a ella | `AuditEventRecord` (`category: "control"`, `action: "mensaje_usuario"` o `"respuesta_agente"`, `toActorId` en `evidenceJson`) | `messageEntrySchema` | `toActorId` no está en `evidenceSchema`: se lee solo en el servidor |
| Compromiso de Rosa | `DeliveryCommitmentRecord` | `deliveryCommitmentSchema` | Sin cambios |
| Solicitud de conformidad | `InternalNotice` (`kind: "solicitud_conformidad"`, `recipientId` = dueño de la cuadrilla) | Nueva entrada `conformity_request` en `conversation.schemas.ts` | Cambio de contrato de conversación, que se acuerda con Mike (consumidor de la interfaz) |
| Confirmación o declinación de Luis | `DecisionEventRecord` y, si se aplica, `Work.planVersion`, `WorkAssignment` y reservas de `InventoryRecord` | `decisionRecordSchema`, `proposalDecisionRequestSchema` | Sin cambios de contrato |

## Risks / Trade-offs

- **[Alcance grande para el tiempo del evento]** → Las tareas están ordenadas para que el grupo 1 (sesiones) y el grupo 3 (conformidad de Luis) entreguen el plan v2 aunque el grupo 2 (Rosa en vivo) se atrase. La respuesta progresiva es P1 y se puede omitir.
- **[Rosa escribe algo malicioso o fuera de tema]** → Procedimiento fijo (decisión 3), `validarCompromiso`, registro de instrucciones ignoradas y escenario de prueba con instrucción incrustada.
- **[Latencia del modelo al interpretar a Rosa]** → Una sola llamada con `effort: "low"`, más el indicador «el agente está trabajando» ya existente. Si falla, se responde 503 sin cambios y Rosa puede reenviar.
- **[Romper pruebas existentes al apagar el guion]** → `respuestasGuionadas: true` explícito en esas pruebas. La suite completa debe seguir en verde en cada grupo.
- **[Cambios en código de otros dueños (Nico: S4 y herramientas; Mike: interfaz; Seba: avisos)]** → Cada tarea indica el dueño sugerido, deja comentarios «Revisión para <dueño>» en el código tocado y avisa en el commit.
- **[Rosa dentro de la app no es su canal real]** → Se declara como simulación de canal en la definición funcional y en el guion de la demo.

## Migration Plan

1. Después de hacer pull: `pnpm install`, `pnpm db:push` y reiniciar el servidor. No hay migración de datos: la semilla habilita a Rosa en bases existentes.
2. Para volver atrás, basta con revertir los commits del cambio. La cuenta de Rosa queda con `loginEnabled: true`, pero sin acceso, porque `WEB_ROLES` vuelve a excluir `supplier`.
