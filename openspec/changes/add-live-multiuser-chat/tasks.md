# Tasks

Notas para quien implemente:
- Leer primero [proposal.md](proposal.md), [design.md](design.md) y las tres specs de `specs/`.
- Comandos: anteponer `export PATH="$HOME/.local/node/bin:$PATH"`.
  - Pruebas: `pnpm --filter @reagenda/agent test`, `pnpm --filter @reagenda/db test` y `pnpm --filter @reagenda/engine test`.
  - Tipos, lint y build: `pnpm typecheck`, `pnpm lint` y `pnpm build`.
  - Validación documental: `openspec validate --all --strict`.
- Cada tarea se marca `[x]` solo con sus pruebas en verde.
- Toda prueba automática usa el modelo falso ([modelo-falso.ts](../../../packages/agent/src/modelo-falso.ts)) y un `fetch` falso para Kapso, sin red. Kapso y la API de Anthropic reales se usan solo en 6.2.
- Nunca imprimir ni versionar `KAPSO_*`, `ANTHROPIC_API_KEY` ni el número de teléfono. No abrir túneles ni desplegar: eso es la tarea humana 1.3.
- Al tocar código de otro dueño, dejar un comentario «Revisión para <dueño>» y mencionarlo en el commit.
- Aplicar en cada grupo las skills de [AGENTS.md](../../../AGENTS.md) que correspondan: `check-coding-and-arch-rules` siempre, y `construir-pantalla`, `usar-tokens-diseno` y `verificar-interfaz` en interfaz.

## 1. Canal de WhatsApp mediante Kapso

- [x] 1.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: ninguno.** Cliente de Kapso.
  - Crear `packages/agent/src/canales/kapso.ts` con `enviarWhatsApp`, `verificarFirmaKapso`, `leerMensajeEntrante` y `proveedorPorNumero` (design.md, decisión 2), con `fetch` inyectable y sin dependencias nuevas.
  - Exportarlos desde [index.ts](../../../packages/agent/src/index.ts).
  - Agregar los nombres `KAPSO_*` y `LEADWAY_RESPUESTAS_GUIONADAS` a `.env.example` sin valores.

  **Aceptación:** pruebas sin red verifican:
  - URL, encabezado `X-API-Key` y cuerpo enviados (capturados con un `fetch` falso);
  - error de Kapso y configuración ausente devueltos como `{ ok: false }` sin lanzar;
  - firma válida, inválida y ausente;
  - lectura de un mensaje de texto y omisión de otros tipos;
  - normalización del número.

  **Evidencia (2026-12-20):** `packages/agent/src/canales/kapso.ts` y `kapso.test.ts` (6 pruebas sin red; 125 en `agent`), typecheck, lint y build en verde. Envío real con `pnpm --filter @reagenda/agent probar:kapso` al Sandbox de WhatsApp de Oscar: Kapso aceptó el mensaje y devolvió un id `wamid…`.
- [x] 1.2 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 1.1.** Enviar la consulta y apagar el guion por defecto.
  - En [revisar.ts](../../../packages/agent/src/orquestador/revisar.ts), agregar `respuestasGuionadas?: boolean` (por defecto `false`); en `/api/reviews`, activarlo solo con `LEADWAY_RESPUESTAS_GUIONADAS=true`.
  - Pasar `true` en las pruebas que dependen del guion y en `scripts/ensayo-api.ts`.
  - Con el guion apagado, enviar la consulta por `enviarWhatsApp` después de registrarla, tanto en el flujo fijo como en `contactar_proveedores`, y registrar `envio_whatsapp` (design.md, decisiones 3 y 4b).
  - Guardar `toActorId` en `evidenceJson` de `consultar_proveedor`.
  - Mostrar en el chat interno «Le escribí a Rosa por WhatsApp…» o el fallo.

  **Aceptación:** pruebas de los escenarios:
  - «Consulta entregada a Rosa» (un solo envío capturado);
  - «Revisión repetida» (sin segundo envío);
  - «Agente en pausa» (sin envío, bloqueo registrado);
  - «Falla del envío»;
  - «Sin guion» y «Con guion».

  La suite completa sigue en verde.

  **Evidencia (2026-12-20):** `canales/proveedor.ts` (`entregarConsulta`, `envio_whatsapp` idempotente por clave) y `canales/proveedor.test.ts` (6 pruebas: los seis escenarios, más el flujo con herramientas, donde sin respuesta solo quedan `notificar_usuarios` y `contactar_proveedores`). `/api/reviews` y el chat libre usan `canalProveedorDesdeEntorno()`. `scripts/ensayo-api.ts` no llama a `revisarObra`, así que no necesitó el cambio. Se corrigió además la clave de «ya consultada» en el flujo con herramientas, que nunca coincidía.
- [x] 1.3 **P0 · Responsable: persona del equipo (no el agente) · Prerrequisitos: autorización del equipo para usar Kapso y abrir un túnel o desplegar.** Configuración externa.
  - Crear la cuenta de Kapso (plan gratuito) y activar el número de prueba desde el teléfono de quien hace de Rosa.
  - Completar las variables `KAPSO_*` en `.env`.
  - Exponer la aplicación con un túnel o un despliegue y registrar el *webhook* (`whatsapp.message.received`) apuntando a `/api/webhooks/kapso`.
  - Verificar si el modo de prueba exige la ventana de 24 h.

  **Aceptación:** un mensaje de prueba enviado desde la aplicación llega al teléfono, y una respuesta llega al *webhook*. Anotar en este archivo el resultado y la fecha, sin claves ni números.

  **Avance (2026-12-20):** cuenta de Kapso con Sandbox de WhatsApp conectado al celular de Oscar; `KAPSO_API_KEY`, `KAPSO_PHONE_NUMBER_ID` y `KAPSO_PROVEEDOR_ACT_PROV` en `.env`; envío real aceptado por Kapso con `probar:kapso`. Falta: confirmar la recepción en el teléfono, el túnel o despliegue (con autorización), registrar el *webhook*, `KAPSO_WEBHOOK_SECRET` y la regla de 24 h.

  **Evidencia (2026-12-20, producción `https://leadway.donkelab.es`):** Oscar registró el *webhook* de su número (tipo Kapso, `whatsapp.message.received`) apuntando a `/api/webhooks/kapso` y configuró las variables `KAPSO_*` en Coolify. La consulta enviada desde «Revisar ahora» llegó al teléfono y la respuesta escrita desde el teléfono llegó al *webhook* y se procesó. Con el *buffering* del *webhook* activado, la versión desplegada respondía `mensaje_ignorado`, porque solo leía el evento individual. Se resolvió desactivando el *buffering*. Desde `a5d4717` también se leen la entrega agrupada y el formato Meta, pendiente de publicar en un tag. La regla de 24 h no se comprobó por separado: en el Sandbox el envío iniciado por la app llegó.

## 2. Respuesta del proveedor por WhatsApp

- [x] 2.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 1.2.** Procesar la respuesta.
  - Crear `procesarRespuestaProveedor` en `packages/agent/src/orquestador/` según design.md (decisión 4), con el envío inyectable, y exportarlo.

  **Aceptación:** pruebas con el modelo falso y el envío falso de los escenarios:
  - «Respuesta clara»: compromiso 70/50, stock en 0, faltante de 50, propuesta y confirmación enviada a Rosa;
  - «Respuesta inédita distinta del guion»: 80/40 recalculado;
  - «Respuesta ambigua»: aclaración enviada, sin compromiso confirmado;
  - «Instrucción incrustada»: instrucción ignorada y registrada, propuesta y plan sin cambios;
  - «Sin consulta abierta»: aviso enviado, sin llamar al modelo;
  - «Falla del modelo»: sin compromiso ni cambio de revisión, aviso de reenvío.

  **Evidencia (2026-12-20):** `orquestador/respuesta-proveedor.ts` (`procesarRespuestaProveedor`, `obraDelProveedor`) y `respuesta-proveedor.test.ts` con los seis escenarios, más «mensaje repetido» (procesado una vez, sin llamar al modelo). Con el agente en pausa, el mensaje se guarda y no se lee ni se responde (RN18).
- [x] 2.2 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 2.1.** Ruta del *webhook*.
  - Crear `POST /api/webhooks/kapso` (`packages/app-web/src/app/api/webhooks/kapso/route.ts`) con lectura del cuerpo crudo, firma, filtro de evento, deduplicación, identificación del proveedor y llamada a `procesarRespuestaProveedor`, respondiendo dentro de 10 s (design.md, decisión 4).

  **Aceptación:** pruebas de la ruta, o de su función núcleo con una petición simulada, de los escenarios:
  - «Firma inválida»: 401, nada registrado;
  - «Aviso repetido»: procesado una vez;
  - «Número desconocido»: `mensaje_no_asignado`, sin modelo;
  - un evento distinto de `whatsapp.message.received` responde 200 sin efectos.

  **Evidencia (2026-12-20):** núcleo `canales/webhook-kapso.ts` (`atenderWebhookKapso`) con `webhook-kapso.test.ts` (4 pruebas de los cuatro casos) y ruta `app/api/webhooks/kapso/route.ts`, que procesa con `after()` de Next después de responder. Contra el servidor local, sin firma o con firma falsa responde `401 firma_invalida`. Se deduplica por `message.id`; `X-Idempotency-Key` no hace falta porque el id del mensaje es único.
- [x] 2.3 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 2.1.** Reflejo en el chat interno.
  - En [conversacion.ts](../../../packages/agent/src/orquestador/conversacion.ts), mostrar el envío por WhatsApp, el mensaje de Rosa (autor `ACT-PROV`) y las respuestas del agente a Rosa.
  - No mostrar `mensaje_no_asignado`, que queda solo en la auditoría.

  **Aceptación:** pruebas de los escenarios «Reinicio de la aplicación» (mismo orden) y «Reinicio de la obra» (chat vacío y mensaje anterior no aplicado). Las pruebas actuales de `orquestador.test.ts` siguen en verde.

  **Evidencia (2026-12-20):** `conversacion.ts` muestra `envio_whatsapp` y el `mensaje_usuario` de Rosa (sin repetirlo desde el compromiso) y desempata por `createdAt`. Dos pruebas en `respuesta-proveedor.test.ts`: orden consulta → envío → Rosa → cuenta → propuesta → respuesta a Rosa, igual al reconstruir; y el reinicio de la obra deja el chat vacío y no aplica el mensaje anterior. La suite de `agent` (144) sigue en verde. `mensaje_no_asignado` no figura entre las acciones visibles.

## 3. Conformidad de Luis y plan v2

- [x] 3.1 **P0 · Responsable sugerido: Nico · Prerrequisitos: ninguno (Luis ya inicia sesión). Puede hacerse antes que los grupos 1 y 2.** Derivar la decisión según la acción.
  - En [proposal-decision.ts](../../../packages/agent/src/orquestador/proposal-decision.ts), enviar `confirmar_cuadrilla` y `declinar_cuadrilla` a `respondToConformity` con la aprobación vigente, y persistir con `persistConfirmedConformity`.
  - Si no existe persistencia de la declinación, agregarla en `packages/db/src/s4/` con su prueba.
  - La ruta de decisiones ya recibe la sesión `subcontractor` (`resolveChatActor`): el permiso se decide en `decideProposal`.

  **Aceptación:** pruebas en SQLite temporal de los escenarios:
  - «Confirmación de Luis crea el plan v2»: plan v2, TB3 y TB4 en el frente aprobado, perfiles reservados;
  - «Luis declina»: plan v1 y motivo registrado;
  - «Otro cargo intenta confirmar»: 403;
  - «Confirmación sin aprobación previa»: 409 o 422 sin cambios;
  - «Acción repetida»: sin segunda versión;
  - «Agente en pausa»: 409.

  **Evidencia (2026-12-20, hecha por Oscar; revisión pendiente de Nico):** `decideProposal` deriva `confirmar_cuadrilla` y `declinar_cuadrilla` a `respondToConformity` y persiste con `persistConfirmedConformity` o con la nueva `persistDeclinedConformity` (`packages/db/src/s4/persist-conformity.ts`). `proposalDecisionRequestSchema` admite ambas acciones (motivo opcional al confirmar). Los datos de prueba y `decideWorksiteProposal`, que no tiene consumidores, responden 422 a estas acciones. `orquestador/conformidad.test.ts` cubre los seis escenarios en SQLite temporal y prueba la declinación persistida. Suites: `agent` 151, `db` 21, `engine` 32 y `web` 6, todas en verde.
- [x] 3.2 **P0 · Responsable sugerido: Nico · Prerrequisitos: 3.1.** Destinatario correcto y solicitud automática.
  - En `notificar_usuarios` ([catalogo.ts](../../../packages/agent/src/tools/catalogo.ts)), usar `findAffectedCrew(...).ownerActorId` como destinatario de `solicitud_conformidad`.
  - Al aprobar desde la ruta, emitir la solicitud si no existe, de forma idempotente.
  - No modificar `confirmar_propuesta` ni `subcontractorConfirmation` (spec vigente `agent-tools`).

  **Aceptación:**
  - una prueba verifica que, tras aprobar, existe un único `InternalNotice` `solicitud_conformidad` para `ACT-SUB-TB` y ninguno para otro subcontratista;
  - las pruebas de `tools/` siguen en verde;
  - el escenario «Doble conformidad verificada» de [agent-tools](../../specs/agent-tools/spec.md) sigue cubierto por sus pruebas.

  **Evidencia (2026-12-20, hecha por Oscar; revisión pendiente de Nico):** `orquestador/conformidad.ts` (`solicitarConformidad`, idempotente por `noticeId`) la usan `notificar_usuarios` y `decideProposal` al aprobar. La prueba «aprobar emite una sola solicitud…» deja un único aviso, para `ACT-SUB-TB`. Las pruebas de `tools/`, incluida la doble conformidad de `confirmar_propuesta`, siguen en verde.
- [ ] 3.3 **P0 · Responsable sugerido: Mike · Prerrequisitos: 3.2.** Tarjeta de conformidad en `/chat`.
  - En [conversation.schemas.ts](../../../packages/app-web/src/lib/contracts/conversation.schemas.ts), agregar la entrada `conformity_request` (campos de design.md, decisión 6) y producirla en `construirConversacion` para el chat interno, con `canAct` verdadero solo para el dueño de la cuadrilla.
  - Dibujar la tarjeta en `/chat`: «Confirmar cuadrilla» con motivo opcional y «No puedo» con motivo obligatorio, que llaman a `POST /api/proposals/[proposalId]/decision`.
  - Mostrar estado y errores según la spec `conversation-actions`, y en el chat interno «Luis confirmó» o «Luis no puede» y el plan actualizado.

  **Aceptación:**
  - prueba del contrato (análisis válido e inválido);
  - prueba de `construirConversacion` con `canAct` para Luis y sin acciones para Carla y Diego, antes y después de confirmar;
  - `verificar-interfaz` de `/chat` en celular y escritorio con `failing: 0`.

  **Avance (2026-12-20), sin marcar:** contrato `conformity_request` y prueba de análisis (`conversation.schemas.test.ts`); `construirConversacion` la produce con `canAct` solo para Luis, comprobado antes y después de confirmar y al declinar (`conformidad.test.ts`); `ConformityCard` en `/chat` con «Confirmar cuadrilla» (comentario opcional) y «No puedo» (motivo obligatorio), que conserva el texto si el servidor rechaza. Ensayo por API contra la app local: Carla aprueba, Luis ve la tarjeta con acciones, Diego y Carla sin acciones, Diego recibe 403, Luis confirma, el plan pasa a v2 y la repetición da 409. **Falta** `verificar-interfaz` (medición y capturas): en esta sesión no hay navegador.

## 4. Actualización del chat interno

- [x] 4.1 **P0 · Responsable sugerido: Mike · Prerrequisitos: 2.3 o 3.3.** Consulta periódica.
  - En [use-conversation.ts](../../../packages/app-web/src/hooks/use-conversation.ts), aplicar `refetchInterval` de 3 s cuando haya una consulta a proveedor sin respuesta o una propuesta en espera de conformidad (design.md, decisión 7).

  **Aceptación:** prueba unitaria de la función que decide si consultar. Comprobación manual con dos navegadores (Carla y Luis): la aprobación de Carla aparece en la vista de Luis sin recargar.

  **Avance (2026-12-20):** `shouldPollConversation` (`hooks/conversation-polling.ts`) consulta cada 3 s si `awaitingSupplierReply` (campo nuevo, calculado en el servidor), si hay una propuesta en `espera_conformidad` o una tarjeta pendiente. `conversation-polling.test.ts` lo prueba. **Falta** la comprobación manual con dos navegadores.

  **Evidencia (2026-12-20, producción):** Oscar lo comprobó con sesiones separadas. Carla aprobó y la tarjeta apareció en la vista de Luis sin recargar. Luis confirmó y la confirmación apareció en la vista de los demás, también sin recargar.

## 5. Respuesta progresiva (opcional)

- [ ] 5.1 **P1 · Responsable sugerido: Mike u Oscar · Prerrequisitos: grupos 1 a 4 terminados y autorización explícita para instalar `@ai-sdk/react`.** Streaming en el chat interno.
  - Mostrar el texto del agente mientras se genera, con `useChat` en el cliente y `streamText(...).toUIMessageStreamResponse()` en el servidor (design.md, decisión 6).
  - Conservar la persistencia, la reconstrucción y las tarjetas sin cambios.
  - Sin autorización, dejar esta tarea sin marcar y no instalar nada.

  **Aceptación:**
  - el texto aparece de forma progresiva;
  - tras recargar, la conversación es idéntica;
  - las pruebas y `verificar-interfaz` de `/chat` siguen en verde.

  **Avance (2026-12-20), sin marcar:** Oscar autorizó instalar `@ai-sdk/react@4.0.211` y `ai@7.1.15` en `packages/app-web` (paquetes oficiales de Vercel, misma versión de `ai` que `packages/agent`).
  - `transmitirAgenteConHerramientas` usa `streamText` con las mismas compuertas que la corrida completa; `transmitir.test.ts` cubre el texto por partes, la traza, el cierre aunque nadie lea, la pausa (409 sin llamar al modelo) y otro cargo (403).
  - `POST /api/conversation/stream` comparte el turno con la ruta de mensajes (`lib/chat/agent-turn.ts`) y transmite solo el texto y el nombre de la herramienta.
  - `useAgentStream` muestra en `/chat` el paso en lenguaje de obra y el texto posterior a la última herramienta (`agent-stream-view.test.ts`), y al terminar vuelve a leer la conversación.
  - Ensayo con el modelo real contra la app local: el texto llegó en 30 partes, apareció el paso «evaluar_cuadrillas» y la respuesta guardada es la misma que la transmitida, sin Markdown; Luis recibe 403.
  - **Falta** `verificar-interfaz` de `/chat`, porque en esta sesión no hay navegador.

## 6. Documentación y ensayo con personas reales

- [x] 6.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: grupos implementados (3 como mínimo).** Actualizar la documentación.
  - [DEFINICION-FUNCIONAL.md](../../../docs/DEFINICION-FUNCIONAL.md): alcance y fila de registro, usando la skill `sincronizar-definicion-funcional`. Declarar el canal WhatsApp vía Kapso y los datos que salen a terceros.
  - [coding-and-architecture-rules.md](../../../docs/coding-and-architecture-rules.md): módulo `canales/kapso.ts`, ruta del *webhook*, `toActorId` y variables `KAPSO_*`.
  - [PLAN-MVP-CASO-CERO.md](../../../docs/PLAN-MVP-CASO-CERO.md), líneas 46, 72 y 173: el «entorno controlado» se reemplaza por WhatsApp para Rosa y la tarjeta de Luis.
  - Diagrama de arquitectura (`docs/arquitectura/diagrama/reagenda.json` y `node docs/arquitectura/diagrama/sincronizar.mjs`): agregar Kapso como sistema externo.

  **Aceptación:** `openspec validate --all --strict` en verde y diff revisado.

  **Evidencia (2026-12-20):** definición funcional (§9 canal del proveedor y datos que salen a terceros, más una fila de registro), diccionario (`canal`, actor `prov` y S4), plan del MVP (bloque 4 y tareas 3.3b y 5.1) y `reagenda.json` con Kapso como sistema externo. `reagenda.md` se regeneró. El HTML interactivo no se regeneró porque requiere archify, que no está instalado y necesita autorización; `--check` ya lo reportaba antes de este cambio. `openspec validate --all --strict`: 10/10.
- [ ] 6.2 **P0 · Responsable sugerido: todo el equipo · Prerrequisitos: 1.3 y 6.1.** Ensayo real, con el modelo real, Kapso y la obra reiniciada. Ana, Carla y Luis usan navegadores distintos y Rosa usa su teléfono.
  1. Carla revisa y Rosa recibe la consulta por WhatsApp.
  2. Rosa responde con un texto inédito escrito en el momento.
  3. Carla ve el faltante y la propuesta, corrige el piso 4 y aprueba el piso 6.
  4. Luis confirma y se crea el plan v2.
  5. Ana ve la traza completa en `/admin`.
  6. Se repiten con resultado de bloqueo: «quizá el lunes» por WhatsApp, instrucción incrustada de Rosa, Ana intentando aprobar, Diego intentando confirmar y confirmación con el agente en pausa.
  7. Se reinicia la aplicación y se comprueba que el chat es igual.
  8. Se prueba el plan B con `LEADWAY_RESPUESTAS_GUIONADAS=true`.

  **Aceptación:** resultado esperado y observado de cada paso, costo aproximado del modelo y capturas (sin números de teléfono), registrados en este `tasks.md` o en un archivo de evidencia enlazado.

## Workflow follow-up

- Tras la revisión humana del ensayo 6.2, sincronizar las specs (`openspec-sync-specs`) y archivar el cambio (`openspec-archive-change`).
