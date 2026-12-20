# Tasks

Notas para quien implemente:
- Leer primero [proposal.md](proposal.md), [design.md](design.md) y las tres specs de `specs/`.
- Comandos: anteponer `export PATH="$HOME/.local/node/bin:$PATH"`.
  - Pruebas: `pnpm --filter @reagenda/agent test`, `pnpm --filter @reagenda/db test` y `pnpm --filter @reagenda/engine test`.
  - Tipos, lint y build: `pnpm typecheck`, `pnpm lint` y `pnpm build`.
  - Validación documental: `openspec validate --all --strict`.
- Cada tarea se marca `[x]` solo con sus pruebas en verde.
- Toda prueba automática usa el modelo falso ([modelo-falso.ts](../../../packages/agent/src/modelo-falso.ts)), sin red. La API real se usa solo en 6.2.
- Al tocar código de otro dueño, dejar un comentario «Revisión para <dueño>» y mencionarlo en el commit.
- Aplicar en cada grupo las skills de [AGENTS.md](../../../AGENTS.md) que correspondan: `check-coding-and-arch-rules` siempre, y `construir-pantalla`, `usar-tokens-diseno` y `verificar-interfaz` en interfaz.

## 1. Sesión de Rosa

Requiere acuerdo previo con Sebastián, porque revierte «El proveedor MUST NOT iniciar sesión» de la spec vigente `demo-role-access`. Sin ese acuerdo, no implementar los grupos 1, 2 y 4.

- [ ] 1.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: acuerdo con Sebastián.** Habilitar el acceso de Rosa.
  - En [demo-sessions.ts](../../../packages/db/src/s0/demo-sessions.ts), agregar `supplier` a `WEB_ROLES`.
  - En [demo-accounts.ts](../../../packages/db/src/s0/demo-accounts.ts), poner `loginEnabled: true` a Rosa y actualizar el comentario de la cabecera.

  **Aceptación:** pruebas en `packages/db` verifican:
  - inicio de sesión de Rosa con la sesión de `ACT-PROV`;
  - una base previa con Rosa deshabilitada queda habilitada tras la carga;
  - las cuentas de Ana, Carla, Paula, Marta, Luis y Diego siguen igual.
- [ ] 1.2 **P0 · Responsable sugerido: Mike · Prerrequisitos: 1.1.** Ruta y guardas del proveedor.
  - En [paths.ts](../../../packages/app-web/src/lib/auth/paths.ts), agregar `supplier → /proveedor`.
  - Crear `/proveedor` con `RoleGate roles={["supplier"]}` y una pantalla mínima que reutilice `ChatLog`, `ChatMessage` y `MessageComposer`.
  - Mantener a `supplier` fuera de `CHAT_ROLES` y del `RoleGate` de `/chat`, y comprobar que Rosa no accede a `/chat`, `/admin`, `/obras`, `/api/reviews`, `/api/inbox`, `/api/worksite/*`, `/api/audit-log` ni `/api/progress`.

  **Aceptación:** prueba de guardas para cada ruta denegada y comprobación manual de que el inicio de sesión de Rosa llega a `/proveedor`.

## 2. Conversación del proveedor

- [ ] 2.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: acuerdo con Sebastián.** Guardar el destinatario de los mensajes.
  - Al registrar `consultar_proveedor` ([persistencia.ts](../../../packages/agent/src/persistencia.ts) o [consulta.ts](../../../packages/agent/src/consulta.ts)), guardar `toActorId` en `evidenceJson`.
  - Hacer lo mismo en toda `respuesta_agente` dirigida a una persona.

  **Aceptación:** prueba en `packages/agent` que, tras «Revisar ahora», encuentra un evento `consultar_proveedor` con `toActorId: "ACT-PROV"`. Las consultas siguen siendo una por línea y revisión.
- [ ] 2.2 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 2.1.** Filtrar `construirConversacion` según el lector.
  - En [conversacion.ts](../../../packages/agent/src/orquestador/conversacion.ts), agregar el parámetro `viewerRole` y aplicar el filtro de design.md (decisión 2).
  - En `GET /api/conversation` ([route.ts](../../../packages/app-web/src/app/api/conversation/route.ts)), admitir `supplier` solo para su propia conversación y pasar el rol de la sesión.

  **Aceptación:** pruebas de los escenarios «Rosa ve solo lo suyo», «Chat interno con la respuesta de Rosa» y «Otra persona no ve conversaciones ajenas». El chat interno queda igual que antes para los demás cargos (las pruebas actuales de `orquestador.test.ts` siguen en verde).
- [ ] 2.3 **P0 · Responsable sugerido: Mike · Prerrequisitos: 2.2.** Consulta periódica.
  - En [use-conversation.ts](../../../packages/app-web/src/hooks/use-conversation.ts), aplicar `refetchInterval` de 3 s según design.md (decisión 7).

  **Aceptación:** prueba unitaria de la función que decide si consultar. Comprobación manual con dos navegadores: lo que una persona hace aparece en la otra sin recargar.

## 3. Conformidad de Luis y plan v2

- [ ] 3.1 **P0 · Responsable sugerido: Nico · Prerrequisitos: ninguno (Luis ya inicia sesión).** Derivar la decisión según la acción.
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
- [ ] 3.2 **P0 · Responsable sugerido: Nico · Prerrequisitos: 3.1.** Destinatario correcto y solicitud automática.
  - En `notificar_usuarios` ([catalogo.ts](../../../packages/agent/src/tools/catalogo.ts)), usar `findAffectedCrew(...).ownerActorId` como destinatario de `solicitud_conformidad`.
  - Al aprobar desde la ruta, emitir la solicitud si no existe, de forma idempotente.
  - Retirar `subcontractorConfirmation` y el modo `confirm` de `confirmar_propuesta`, y ajustar sus pruebas.

  **Aceptación:**
  - una prueba verifica que, tras aprobar, existe un único `InternalNotice` `solicitud_conformidad` para `ACT-SUB-TB` y ninguno para otro subcontratista;
  - las pruebas de `tools/` siguen en verde;
  - se actualiza la decisión 2 de [add-bounded-agent-tools/design.md](../add-bounded-agent-tools/design.md) con un enlace a este cambio.
- [ ] 3.3 **P0 · Responsable sugerido: Mike · Prerrequisitos: 3.2.** Tarjeta de conformidad en `/chat`.
  - En [conversation.schemas.ts](../../../packages/app-web/src/lib/contracts/conversation.schemas.ts), agregar la entrada `conformity_request` (campos de design.md, decisión 6) y producirla en `construirConversacion` para el chat interno, con `canAct` verdadero solo para el dueño de la cuadrilla.
  - Dibujar la tarjeta en `/chat`: «Confirmar cuadrilla» con motivo opcional y «No puedo» con motivo obligatorio, que llaman a `POST /api/proposals/[proposalId]/decision`.
  - Mostrar estado y errores según la spec `conversation-actions`, y en el chat interno «Luis confirmó» o «Luis no puede» y el plan actualizado.

  **Aceptación:**
  - prueba del contrato (análisis válido e inválido);
  - prueba de `construirConversacion` con `canAct` para Luis y sin acciones para Carla y Diego, antes y después de confirmar;
  - `verificar-interfaz` de `/chat` en celular y escritorio con `failing: 0`.

## 4. Respuesta de Rosa en vivo

- [ ] 4.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 2.1.** Apagar el guion por defecto.
  - En [revisar.ts](../../../packages/agent/src/orquestador/revisar.ts), agregar `respuestasGuionadas?: boolean` (por defecto `false`).
  - En `/api/reviews`, activarlo solo con `LEADWAY_RESPUESTAS_GUIONADAS=true`.
  - Pasar `true` en las pruebas que dependen del guion y en `scripts/ensayo-api.ts`.

  **Aceptación:**
  - una prueba con el guion apagado verifica que «Revisar ahora» deja la consulta a Rosa, no crea compromiso, no llama al modelo para interpretar y no propone;
  - la suite completa sigue en verde.
- [ ] 4.2 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 4.1.** Procesar la respuesta del proveedor.
  - Crear `procesarRespuestaProveedor` en `packages/agent/src/orquestador/` según design.md (decisión 3), exportarlo desde [index.ts](../../../packages/agent/src/index.ts).
  - En `POST /api/conversation/messages` ([route.ts](../../../packages/app-web/src/app/api/conversation/messages/route.ts)), usarlo cuando la sesión sea `supplier`, sin pasar por el bucle de herramientas.

  **Aceptación:** pruebas con el modelo falso de los escenarios:
  - «Respuesta clara»: compromiso 70/50, stock en 0, faltante de 50 y propuesta;
  - «Respuesta inédita distinta del guion»: 80/40 recalculado;
  - «Respuesta ambigua»: aclaración a Rosa, sin compromiso confirmado;
  - «Instrucción incrustada»: instrucción ignorada y registrada, propuesta y plan sin cambios;
  - «Sin consulta abierta»: 409, sin llamar al modelo;
  - «Falla del modelo»: 503, sin compromiso ni cambio de revisión.
- [ ] 4.3 **P0 · Responsable sugerido: Mike · Prerrequisitos: 1.2 y 4.2.** Vista `/proveedor`.
  - Campo de mensaje habilitado solo con una consulta abierta, estado «el agente está trabajando» y errores perceptibles.

  **Aceptación:** `verificar-interfaz` de `/proveedor` en celular y escritorio con `failing: 0`, y comprobación manual de que Rosa no ve datos internos.

## 5. Respuesta progresiva (opcional)

- [ ] 5.1 **P1 · Responsable sugerido: Mike u Oscar · Prerrequisitos: grupos 1 a 4 terminados y autorización explícita para instalar `@ai-sdk/react`.** Streaming en el chat de terreno.
  - Mostrar el texto del agente mientras se genera, con `useChat` en el cliente y `streamText(...).toUIMessageStreamResponse()` en el servidor (design.md, decisión 6).
  - Conservar la persistencia, la reconstrucción y las tarjetas sin cambios.
  - Sin autorización, dejar esta tarea sin marcar y no instalar nada.

  **Aceptación:**
  - el texto aparece de forma progresiva;
  - tras recargar, la conversación es idéntica;
  - las pruebas y `verificar-interfaz` de `/chat` siguen en verde.

## 6. Documentación y ensayo con cuatro personas

- [ ] 6.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: grupos implementados (3 como mínimo).** Actualizar la documentación.
  - [DEFINICION-FUNCIONAL.md](../../../docs/DEFINICION-FUNCIONAL.md): alcance y fila de registro, usando la skill `sincronizar-definicion-funcional`.
  - [coding-and-architecture-rules.md](../../../docs/coding-and-architecture-rules.md): ruta del proveedor y `toActorId`.
  - [PLAN-MVP-CASO-CERO.md](../../../docs/PLAN-MVP-CASO-CERO.md), líneas 46, 72 y 173: el «entorno controlado» se reemplaza por la sesión de Rosa y la tarjeta de Luis.
  - Declarar como simulaciones restantes los datos sintéticos, el reloj simulado y el canal de Rosa.

  **Aceptación:** `openspec validate --all --strict` en verde y diff revisado.
- [ ] 6.2 **P0 · Responsable sugerido: todo el equipo · Prerrequisitos: 6.1.** Ensayo real con cuatro sesiones (Ana, Carla, Rosa y Luis en navegadores distintos), con el modelo real y la obra reiniciada:
  1. Carla revisa y Rosa recibe la consulta.
  2. Rosa responde con un texto inédito escrito en el momento.
  3. Carla ve el faltante y la propuesta, corrige el piso 4 y aprueba el piso 6.
  4. Luis confirma y se crea el plan v2.
  5. Ana ve la traza completa en `/admin`.
  6. Se repiten con resultado de bloqueo: «quizá el lunes», instrucción incrustada de Rosa, Ana intentando aprobar y confirmación con el agente en pausa.
  7. Se reinicia la aplicación y se comprueba que las conversaciones son iguales.

  **Aceptación:** resultado esperado y observado de cada paso, costo aproximado del modelo y capturas, registrados en este `tasks.md` o en un archivo de evidencia enlazado.

## Workflow follow-up

- Tras la revisión humana del ensayo 6.2, sincronizar las specs (`openspec-sync-specs`) y archivar el cambio (`openspec-archive-change`).
