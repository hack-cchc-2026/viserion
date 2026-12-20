# Tasks

Notas para quien implemente:
- Leer primero [proposal.md](proposal.md), [design.md](design.md) y las dos specs de `specs/`.
- Comandos: anteponer `export PATH="$HOME/.local/node/bin:$PATH"`.
  - Pruebas: `pnpm --filter @reagenda/agent test`, `pnpm --filter @reagenda/db test` y `cd packages/app-web && pnpm test`.
  - Tipos, lint y build: `pnpm typecheck`, `pnpm lint` y `pnpm build`.
  - Tokens: `bash .agents/skills/usar-tokens-diseno/scripts/verificar-tokens.sh`.
  - Validación documental: `openspec validate --all --strict`.
- Cada tarea se marca `[x]` solo con su evidencia. Las pruebas automáticas usan el modelo falso y un envío falso, sin red.
- La pantalla `/obras/[workId]` es de Mike. No se toca `page.tsx` antes de acordar el prototipo (tarea 1.2). Los cambios a código ajeno llevan «Revisión de Oscar para <dueño>».

## 1. Prototipo y diseño (antes del código)

- [ ] 1.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: ninguno.** Prototipo navegable `prototypes/leadway-informe.html`.
  - HTML autónomo con los colores, tipografías y radios de `packages/app-web/src/styles/tokens.css` copiados como variables, y datos sintéticos del caso cero.
  - Apartados «Leadway» (pantalla completa) y «Partidas» (tablero actual), con la marca de cambios.
  - Mascota con el isotipo, etiqueta de estado, frase y las cinco herramientas que se encienden.
  - Estados navegables del caso cero:
    - revisando;
    - espera al proveedor;
    - propone el piso 4;
    - corregida, propone el piso 6;
    - espera a Luis;
    - plan v2;
    - en pausa;
    - error con reintento.
  - «Ver como Ana», sin acciones de decisión.
  - Selector de modo claro y oscuro; movimiento desactivado con `prefers-reduced-motion`.
  - Enlace desde [prototypes/index.html](../../../prototypes/index.html).

  **Aceptación:** se abre sin servidor en el navegador. A 320, 390 y 1440 px no hay *scroll* horizontal ni botones visibles bajo 44 px, y cada estado se alcanza con un control visible. Revisado por Oscar en el navegador, en claro y oscuro.

  Avance 2026-12-20: tres iteraciones con Oscar (menos información, mascota con el isotipo, proveedores en genérico, herramientas visibles, tarjetas del tablero real y apartados). Medido con marcos de ancho exacto y Chrome sin ventana: sin desborde a 320 px; el guion de interacción pasa sin errores. Falta la revisión final de Oscar en el navegador y el enlace desde `prototypes/index.html`.

- [ ] 1.2 **P0 · Responsable: Mike y Valentina, con Oscar · Prerrequisitos: 1.1.** Acordar el aspecto.

  **Aceptación:** comentarios de Mike y Valentina aplicados al prototipo, o registrados como pendientes, con fecha en este archivo.

- [ ] 1.3 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 1.2.** Guías de diseño.
  - `design/ds/componentes/InformeAgente.md` (mascota, etiqueta de estado, frase, decisión y plegado) y `HerramientasAgente.md`, con base shadcn, estados (revisando, espera de otros, decisión, al día, pausa y error), reglas y fuente.
  - `design/pantallas/obra-v1.md` con la composición en celular y escritorio.

  **Aceptación:** las guías siguen el formato de las existentes (por ejemplo [EstadoAgente.md](../../../design/ds/componentes/EstadoAgente.md)) y citan los requisitos de `site-briefing`.

## 2. Revisión terminada y avance

- [x] 2.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: ninguno.** Registrar `revision_terminada` (design.md, decisión 1).
  - `revisarPreventivamente` recibe `origin` (`daily`, `entry` o `manual`) y, al terminar con éxito, registra el evento con revisión, hora simulada, origen y contadores.
  - En pausa o con falla no lo registra.
  - La corrida diaria pasa `daily` y «Revisar ahora» pasa `manual`.

  **Aceptación:** pruebas en `packages/agent` de la corrida completada (un evento con origen correcto), la obra en pausa (ninguno), la falla del modelo (ninguno) y la corrida repetida (sin avisos ni consultas duplicados). Las pruebas existentes de `daily-preventive-analysis` siguen en verde.

  Evidencia 2026-12-20: `packages/agent/src/orquestador/informe.test.ts`: corrida completada con un evento y origen `entry`; pausa sin evento ni modelo; tope del modelo sin `revision_terminada` (deja `revision_fallida`); dos corridas con una sola consulta. Suite del agente 175/175. La prueba de Seba «el lote bajo demanda y el tick coincidentes…» falló con la primera versión: el mismo `eventId` en corridas simultáneas. Se corrigió y la suite web quedó 34/34. Ensayo local: repetir la revisión no creó avisos nuevos (`InternalNotice` se mantuvo en 6).

- [x] 2.2 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 2.1.** Aviso de avance `alAvanzar` (design.md, decisión 2).
  - Emite las fases fijas (`despacho`, `suministros`, `agente`) y cada herramienta registrada por el ejecutor.
  - Sin `alAvanzar`, el comportamiento no cambia.

  - `grupoDelPaso` asigna cada fase y herramienta a Compras, Bodega, Proveedores, Cuadrillas o Avisos (design.md, decisión 2).

  **Aceptación:**
  - prueba con el modelo falso que recoge los pasos en orden y comprueba que solo aparecen herramientas efectivamente invocadas; en una revisión sin faltante no aparece `redistribuir_carga`;
  - prueba que recorre `ESQUEMAS_HERRAMIENTAS` y falla si una herramienta no tiene grupo.

  Evidencia 2026-12-20: la prueba «2.1 y 2.2» recoge `despacho`, `suministros`, `agente`, `notificar_usuarios` y `contactar_proveedores`, en ese orden y sin `redistribuir_carga`. La prueba «2.2» recorre `NOMBRES_HERRAMIENTAS`, la lista de la que salen los esquemas. Además, `HERRAMIENTAS` es un `Record<NombreHerramienta, …>`: una herramienta sin grupo no compila. Revisión de Oscar para Nico: el gancho `alAvanzar` en `contexto.ts` y `ejecutor.ts` es opcional y no cambia la traza.

## 3. Informe y rutas

- [x] 3.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 2.1.** Construir el informe en `packages/agent` y el contrato `briefing.schemas.ts` (design.md, decisión 3).
  - Función pura sobre los registros de la obra: estado, `agentState` según el cargo, hora y origen, frase, `done[]`, `decisions[]` con `canAct`, `waiting[]`, `toolsUsed[]` y `workItemsVersion`.
  - Relacionar cada campo con su origen en `schema.prisma` en un comentario del contrato.

  **Aceptación:** pruebas de los escenarios de «Contenido del informe»:
  - el caso cero tras la revisión;
  - envío fallido al proveedor (no se da por enviado);
  - `agentState` para Carla y para Ana con la misma propuesta, en pausa y tras una falla;
  - `toolsUsed[]` del caso cero sin Cuadrillas antes de la respuesta del proveedor;
  - `workItemsVersion` cambia cuando cambia el faltante de una partida y no con una decisión que no la toca;
  - reconstrucción idéntica con los mismos registros;
  - `canAct` solo para `site_manager`.
  Más una prueba de análisis del contrato con un informe válido y casos inválidos.

  Evidencia 2026-12-20: `informe.test.ts`:
  - caso cero tras revisar, sin códigos ni nombres de proveedor;
  - envío fallido;
  - Carla y Ana con la misma propuesta, pausa y falla;
  - `toolsUsed` sin Cuadrillas;
  - huella;
  - reconstrucción idéntica;
  - `canAct` solo para terreno.
  El contrato está en `lib/contracts/briefing.schemas.test.ts`. La huella depende solo del estado y el faltante de las partidas, así que una decisión que no los toca no la cambia por construcción; no hay prueba aparte de ese caso.

- [x] 3.2 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 2.2 y 3.1.** Rutas `GET /api/briefing` y `POST /api/briefing/review`, con candado por obra (design.md, decisiones 3 y 4).
  - 403 para cargos que no revisan.
  - 409 en pausa y con revisión en curso.
  - Transmisión de `data-paso` y `data-fin`.
  - La revisión se completa aunque el cliente se desconecte.

  **Aceptación:** pruebas de la lógica de candado y del manejo de cargo y pausa, más un ensayo contra la app local con `curl` que muestre los pasos transmitidos, un segundo `POST` simultáneo con 409 y el informe `listo` después. El ensayo usa el modelo real una sola vez.

  Avance 2026-12-20 (sin marcar):
  - Candado probado en `lib/briefing/review-registry.test.ts`.
  - Ensayo con `curl` contra la app local:
    - pasos `data-paso` reales y `data-fin`;
    - 403 a Diego;
    - 409 con el agente en pausa, que Ana pausó y luego reanudó;
    - informe `listo` después.
  - Cerrado 2026-12-20, con la obra reiniciada y el modelo real (con autorización de Oscar): la primera revisión tardó 5,1 s; un segundo `POST` 400 ms después recibió 409 «Leadway ya está revisando esta obra»; el informe dijo `revisando` mientras tanto y `listo` al terminar. Pasos transmitidos: `despacho` > `suministros` > `avisos_internos` > `agente` > `notificar_usuarios` > `contactar_proveedores`. La consulta salió por WhatsApp al sandbox de Oscar.

## 4. Interfaz

- [ ] 4.1 **P0 · Responsable sugerido: Oscar con revisión de Mike · Prerrequisitos: 1.2, 1.3 y 3.2.** `WorksiteViews`, `AgentBriefing`, `AgentMascot` y `AgentTools` en `/obras/[workId]` (design.md, decisiones 5, 6 y 8).
  - Apartados «Leadway» y «Partidas», con `WorkItemsBoard` sin cambios y la marca de cambios por `workItemsVersion`.
  - Revisión automática solo si `falta_revisar` y el cargo puede revisar; «Revisar de nuevo».
  - «Aprobar» y «Corregir» con `useProposalDecision`; «Preguntar en el chat» lleva a `/chat`.
  - Consulta cada 3 s mientras hay `waiting[]` o `revisando`.
  - Datos de prueba en `lib/api/mock` para cada estado.
  - Aplicar `construir-pantalla` y `usar-tokens-diseno`.

  **Aceptación:**
  - pruebas unitarias de la decisión de revisar al cargar, de la consulta periódica y de la marca de cambios;
  - `verificar-tokens.sh` sin hallazgos;
  - `verificar-interfaz` en celular y escritorio, en claro y oscuro, con `failing: 0` y capturas comparadas con el prototipo acordado.

  Avance 2026-12-20 (sin marcar; Oscar autorizó implementar antes de 1.2 y 1.3):
  - Componentes en `app/obras/[workId]/_components/`; «Revisión de Oscar para Mike» en `page.tsx` y en `lib/worksite/work-item-cards.ts`.
  - Pruebas de `shouldReviewOnEntry`, `pollIntervalOf` y `partidasChanged` en `briefing-view.test.ts`.
  - `verificar-tokens.sh` sin hallazgos.
  - Medición con el script de la skill, en Chrome sin ventana por el protocolo de depuración local, sesión de Carla: 40 casos (ruta real y 7 estados fijos en una ruta temporal ya borrada) en 320, 390, 768, 1024 y 1440 px, `failing: 0`. Ruta real como Carla y como Ana: 5 casos cada una, `failing: 0`. Consola sin errores.
  - Capturas a 390 y 1440 px, claro y oscuro. Con `prefers-reduced-motion: reduce` las animaciones quedan en `none`.
  - Interacción: el diálogo «Corregir» exige motivo; «Preguntar en el chat» lleva a `/chat`; la marca aparece solo con cambios y se apaga al abrir Partidas.
  - Falta:
    - comparar con el prototipo acordado (1.2);
  - Corregido 2026-12-20:
    - el encabezado de la obra pasa a una línea en celular, con los accesos como íconos con nombre accesible (Revisión de Oscar para Mike); a 390 px el informe completo cabe en la pantalla;
    - «Revisar Partidas» (de Seba) se reemplaza por el botón «Revisar de nuevo» del informe, con texto (Revisión de Oscar para Seba en `WorksiteActions.tsx`);
    - al terminar una revisión desde el informe se vuelve a pedir el tablero de Partidas al servidor (`router.refresh`).
  - Medición de la ruta real como Carla y como Ana tras los cambios: 5 casos cada una con `failing: 0` y la consola sin errores.

- [x] 4.2 **P0 · Responsable sugerido: Oscar · Prerrequisitos: 4.1.** Ensayo de los escenarios con la app local.
  - Obra reiniciada: Carla entra y ve la revisión y el informe.
  - Segunda visita: no se revisa.
  - Dos pestañas: una sola revisión.
  - Pausa: no se revisa.
  - Carla aprueba desde el informe y Luis confirma desde el chat: el informe de Carla se actualiza sin recargar.
  - Ana ve el informe sin «Aprobar» y la etiqueta no le pide una decisión.
  - Las herramientas se encienden en el orden real y Cuadrillas no se marca antes de la respuesta del proveedor.
  - Con la respuesta del proveedor, «Partidas» muestra la marca y se quita al abrirla.

  **Aceptación:** resultado de cada escenario anotado en este archivo con fecha.

  Avance 2026-12-20 (sin marcar):
  - Carla entra con la revisión borrada: la pantalla revisa sola y termina «al día», con origen `entry`.
  - Las 12 visitas siguientes de Carla y Ana no revisaron.
  - Pausa: 409 y la pantalla en pausa.
  - Ana: informe sin acciones de decisión, en la ruta temporal.
  - Herramientas reales: Bodega, Compras y Avisos, sin Cuadrillas.
  - Cerrado 2026-12-20 con el modelo real:
    - dos pestañas: una sola revisión; la otra recibió 409 y vio `revisando`;
    - sin respuesta del proveedor, Cuadrillas no se encendió;
    - respuesta del proveedor: en local no llega el webhook firmado de Kapso, así que se llamó a `procesarRespuestaProveedor` (lo mismo que el webhook tras validar la firma) con el texto del guion del caso cero ([R] simulación) y un envío falso. El intérprete real la confirmó y propuso el piso 4;
    - la marca de Partidas apareció («Partidas (con cambios)») porque la huella pasó de `8b6a3940` a `2aec9512`;
    - Carla aprobó desde el informe y vio «Aprobado. Ahora falta el subcontratista»; Luis confirmó por su ruta y la página abierta pasó sola a «Plan al día en la versión 2», sin recargar;
    - Ana vio la propuesta con «La decide el jefe de terreno» y sin acciones.
  - Corregido en el ensayo:
    - las herramientas usadas se acumulan desde el último reinicio (las del procesamiento de la respuesta no se veían);
    - la revisión al entrar se decide una sola vez por carga: con la página abierta, el cambio de revisión por el plan v2 disparaba otra revisión.
  - Encontrado y corregido (revisión para Seba y Nico en `packages/db/src/s1/review-supplies.ts`): cada cambio de revisión volvía a registrar `avisar_sin_oc` y `avisar_sin_aviso_recepcion`. Ahora no se repite el aviso si la restricción no cambió; prueba en `review-supplies.test.mjs`.
  - Segundo ensayo 2026-12-20, tras integrar `improve-leadway-agent-chat` de main, con el modelo real y la obra reiniciada:
    - al entrar Carla, la revisión tardó 14,7 s; pasos en pantalla: «Veo si hay que consultar…», «Aviso a los responsables…» (Avisos), «Consulto a los proveedores…» (Proveedores); la consulta salió por WhatsApp al sandbox (`envio_whatsapp` = enviado);
    - respuesta nueva del proveedor, no del guion («80 planchas el miércoles 23 y las 40 restantes el martes 29»), por `procesarRespuestaProveedor` con envío simulado: el agente calculó «Faltan 40 planchas en B1 y B2» y propuso el piso 4 el lunes 28; se encendieron las cinco herramientas;
    - Carla vio «Partidas (con cambios)», aprobó desde el informe; Luis confirmó; la página de Carla se actualizó sin recargar; Ana vio la propuesta sin acciones.
  - Encontrado y corregido en ese ensayo:
    - el validador de main exigía que el código de material (`MAT-PLANCHA-YC`) apareciera literal en el mensaje del proveedor y dejaba en aclaración toda respuesta válida (revisión para Seba en `validar.ts`, con prueba);
    - tras el plan v2 el informe decía «Todavía no reviso lo último de la obra»; ahora dice «Plan actualizado a la versión 2. Lo confirmaron terreno y el subcontratista.» y sigue pidiendo revisar la versión nueva (prueba en `informe.test.ts`).

## 5. Documentación

- [ ] 5.1 **P0 · Responsable sugerido: Oscar · Prerrequisitos: grupos 2 a 4.**
  - [Definición funcional](../../../docs/DEFINICION-FUNCIONAL.md): flujo del jefe de terreno y fila de registro.
  - [Diccionario](../../../docs/coding-and-architecture-rules.md): rutas, contrato, evento `revision_terminada` y relación con `schema.prisma`.
  - [Plan del MVP](../../../docs/PLAN-MVP-CASO-CERO.md) y [roadmap](../../../docs/ROADMAP.html), si cambia el recorrido de la demo.

  **Aceptación:** `openspec validate --all --strict` en verde y diff revisado.

## Workflow follow-up

- Sincronizar `site-briefing` y el delta de `daily-preventive-analysis` en `openspec/specs/` solo tras la verificación y la revisión humana.
