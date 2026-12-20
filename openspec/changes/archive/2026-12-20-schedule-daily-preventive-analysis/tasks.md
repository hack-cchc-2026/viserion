# Tasks

## 1. Documentación y arquitectura

- [x] 1.1 **P0; responsable sugerido: producto + integración.** Actualizar la fila 1 de `docs/CONTEXTO-PLAN-MVP-CASO-CERO.md` en «What Changes» y las referencias correspondientes de `docs/PLAN-MVP-CASO-CERO.md` para mostrar el tick diario a las 07:00 `America/Santiago` y el POST por lote, manteniendo «Revisar ahora» como disparador manual independiente; verificar que no se alteraron filas no relacionadas.
- [x] 1.2 **P0; responsable sugerido: producto + arquitectura.** Actualizar `docs/DEFINICION-FUNCIONAL.md` y su registro, además de `docs/coding-and-architecture-rules.md`, distinguiendo el disparador propuesto del comportamiento vigente; verificar consistencia con el delta y las fuentes de RN/componentes.
- [x] 1.3 **P0; responsable sugerido: arquitectura.** Actualizar `docs/arquitectura/diagrama/reagenda.json` para mostrar scheduler BullMQ, Redis, POST interno y ruta manual separada; corregir la ruta y raíz del generador, regenerar Mermaid con `node docs/arquitectura/diagrama/sincronizar.mjs` y ejecutar `--check`. Si el HTML generado mantiene desfases, dejarlo intacto hasta autorización expresa para ejecutar Archify y no declarar sincronizadas ambas vistas.

## 2. Contrato y orquestación de dominio

- [x] 2.1 **P0; responsable sugerido: agente/S3 + integración.** Verificar en código y pruebas el flujo upstream `monitor-partida-readiness` y `coordinate-material-shortage` que invocará el tick; registrar evidencia y brechas concretas, sin marcar tareas upstream como completas ni activar capacidades sin prueba.
  - Evidencia de código: `POST /api/reviews` compone la revisión de despacho, las restricciones generales de suministro y `revisarObra(..., usarHerramientas: true)` con sesión humana; `packages/agent/src/orquestador/orquestador.test.ts` cubre recorrido positivo, repetición, pausa, error del modelo y plan sin cambio; las pruebas S1 y S4 en `packages/db` cubren pausa, avisos deduplicados y efectos de persistencia.
  - Verificación ejecutada: `pnpm --filter @reagenda/agent test` (125/125) y `pnpm --filter @reagenda/db test` (21/21).
  - Brecha: `coordinate-material-shortage` conserva pendientes 2.4 y 3.1–3.2; el endpoint diario, su principal técnico y la integración BullMQ→API aún no tienen evidencia. No se marcaron tareas upstream como completas.
- [x] 2.2 **P0; responsable sugerido: contratos/S0 + API.** Añadir los tipos de petición `{}` y respuesta por obra a `packages/db/src/contracts/v1.1.ts`, junto a esquemas estrictos en `packages/app-web/src/lib/contracts/v1.1.schemas.ts`; probar rechazo de campos `actorId`/`role`, resultados completos y estados P-TAB, explicando que no hay persistencia de job en `schema.prisma`.
  - Evidencia: `daily-analysis.schemas.test.ts` valida `{}` y rechaza `actorId`, `role`, `workId`, forma raíz inválida y estados desconocidos; la respuesta tipada incluye estado de obra y aplicabilidad P-TAB.
  - Persistencia: `schema.prisma` mantiene `Work` como fuente de obras y pausa; la búsqueda confirmó que no hay modelo de ejecución diaria. El request y el resumen son transporte efímero, no datos Prisma.
  - Verificación ejecutada: `pnpm --filter @reagenda/web test` (8/8), `pnpm --filter @reagenda/web typecheck` y `pnpm --filter @reagenda/db typecheck`.
- [x] 2.3 **P0; responsable sugerido: agente/S3.** Incorporar en `packages/agent` un principal técnico interno limitado a `review`, sin convertirlo en rol humano; probar que pausa, autorización humana y deduplicación se conservan y que el principal no puede confirmar propuestas, corregir decisiones humanas ni cambiar el plan.
  - Evidencia: `ActorEjecucionAgente` distingue el principal `daily-analysis` de los cargos humanos; el ejecutor solo lo admite en modo `review` y las herramientas de corrección/aprobación lo bloquean. `ejecutor.test.ts` prueba las acciones denegadas, Plan v1 intacto, deduplicación y pausa.
  - Verificación ejecutada: `pnpm --filter @reagenda/agent test` (127/127) y `pnpm --filter @reagenda/agent typecheck`.
- [x] 2.4 **P0; responsable sugerido: agente/S3 + API.** Extraer una única composición de revisión preventiva reutilizable por el endpoint manual y el servicio diario, sin reutilizar sesión ni duplicar la ruta; probar la revisión genérica de suministros y que P-TAB solo se omita cuando su requerimiento no aplique.
  - Evidencia: `revisarPreventivamente` en `packages/agent` compone revisión P-TAB cuando existe su requerimiento, revisión genérica de suministros y orquestación; `/api/reviews` ya consume el servicio manteniendo su guarda de sesión humana. Una prueba verifica P-TAB no aplicable y que la revisión general de suministros sí se invoca.
  - Verificación ejecutada: `pnpm --filter @reagenda/agent test` (127/127) y `pnpm --filter @reagenda/agent typecheck`.

## 3. Endpoint interno por lote

- [x] 3.1 **P0; responsable sugerido: API/seguridad.** Añadir guarda de servicio y `POST /api/internal/daily-analysis` con secreto de entorno, autenticación antes del acceso a Prisma y validación request/response; probar credencial ausente, inválida, válida y cuerpo con identidad no permitida.
  - Evidencia: `POST /api/internal/daily-analysis` delega primero en la guarda/validador; su callback, que crea el modelo y consulta Prisma, solo se ejecuta tras Bearer válido y cuerpo `{}` estricto. No se deriva actor desde el request.
  - Verificación ejecutada: pruebas de `daily-analysis-handler.test.ts` y `daily-analysis-service.test.ts` (3/3), junto con esquemas de contrato; `pnpm --filter @reagenda/web typecheck`.
- [x] 3.2 **P0; responsable sugerido: API/integración.** Enumerar todos los `Work` de Prisma sin filtro de actividad, procesarlos secuencialmente y responder por `workId` con estados `completed`, `paused` o `failed` y aplicabilidad P-TAB; probar varias obras, pausa, error aislado, requerimiento P-TAB ausente y continuidad del lote.
  - Evidencia: `procesarAnalisisPreventivoDiario` consulta todos los `Work`, los ordena por `workId`, los procesa con `for...of` y captura errores por obra. La composición común omite P-TAB si falta `REQ-PTAB-PLANCHAS` y conserva S1 genérico.
  - Verificación ejecutada: `ejecutor.test.ts` cubre varias obras, resultado de pausa, falla aislada, obra sin P-TAB y continuidad; `pnpm --filter @reagenda/agent test` (128/128), `pnpm --filter @reagenda/agent typecheck`, `pnpm --filter @reagenda/web test` (11/11) y `pnpm --filter @reagenda/web typecheck`.

## 4. Scheduler y Redis

- [x] 4.1 **P0; responsable sugerido: runtime/operación.** Crear `packages/scheduler` y agregar BullMQ e ioredis con pnpm, preservando el patrón existente `packages/*`; mantener la antigüedad mínima sin excepciones automáticas y denegar el build opcional `msgpackr-extract`; verificar instalación reproducible y scripts de desarrollo/operación.
- [x] 4.2 **P0; responsable sugerido: runtime/operación.** Registrar un Job Scheduler con ID estable, patrón diario `0 0 7 * * *` y `tz: "America/Santiago"`; probar con reloj controlado que se registra una sola recurrencia y que el reinicio no crea otra.
- [x] 4.3 **P0; responsable sugerido: runtime/integración.** Implementar worker de concurrencia uno que envíe un único POST lógico por corrida, con timeout configurable, credencial de entorno y reintentos/backoff solo para fallos HTTP recuperables; probar errores de red, 4xx no recuperables, 5xx reintentables y respuesta parcial sin reintentar obras exitosas.
- [x] 4.4 **P0; responsable sugerido: runtime/operación.** Actualizar `Dockerfile`, `docker-compose.yml` e `infra/coolify/README.md` para Redis persistente y servicio scheduler, documentando URL privada y variables/secrets requeridos sin generar secretos ni desplegar; verificar arranque y configuración local.
  - Compose construyó ambas imágenes y arrancó web, Redis con AOF y scheduler en un proyecto aislado. Web y Redis quedaron saludables y el worker registró `daily_analysis_scheduler_ready`. Tras reiniciar el scheduler quedó una sola recurrencia a las 07:00 de Santiago.

## 5. Integración y cierre

- [x] 5.1 **P0; responsable sugerido: equipo de desarrollo.** Ejecutar prueba local controlada desde BullMQ/Redis hasta el endpoint y la base SQLite con una obra P-TAB, otra sin esa rama, una pausada y un fallo aislado; repetir un POST para verificar que avisos y consultas no se duplican y que el plan no cambia sin conformidad humana.
  - Dos trabajos inmediatos en la cola real recorrieron worker, HTTP, Next y SQLite con un modelo simulado local. La obra con requerimiento y sin OC falló, la siguiente obra sin P-TAB completó, la pausada quedó sin avisos ni consultas y P-TAB completó. El POST directo confirmó los cuatro estados de despacho. Ambos trabajos conservaron tres avisos y una consulta en P-TAB, sin duplicados, y los cuatro planes quedaron en v1. La recurrencia se comprobó en Redis sin esperar la hora real.
- [x] 5.2 **P0; responsable sugerido: equipo de desarrollo.** Ejecutar pruebas específicas, `pnpm typecheck`, `pnpm lint` y `openspec validate --all --strict`; revisar estado, índice y diff, conservar intactos los conflictos ajenos e informar qué flujo upstream sigue sin evidencia de punta a punta.
  - Pasaron agente (128), web (11), DB (25), scheduler (9), `pnpm typecheck`, `pnpm lint` y `openspec validate --all --strict` (10). Se revisaron índice y diff. Sigue pendiente el ensayo de los 14 pasos y la revisión humana de `coordinate-material-shortage` (3.1–3.2).
- [x] 5.3 **P0; responsable sugerido: revisión Hack CChC + equipo.** Revaluar el criterio de demostración funcional (30 %) y decisiones técnicas (25 %) con la ruta diaria y su evidencia; no afirmar demo completa hasta observar el efecto real por obra, un bloqueo y la aprobación humana.
  - Demostración funcional (30 %, final): evidencia parcial. El ensayo observó el efecto por obra, el bloqueo por pausa y Plan v1 intacto. Falta observar la aprobación y la conformidad humanas dentro del ensayo completo. Decisiones técnicas (25 %): el ensayo respalda separar el reloj del proceso web, aislar fallos por obra y deduplicar al reintentar. Las pruebas del agente verifican por separado que el principal técnico no puede autorizar ni corregir.

## Workflow follow-up

- Especificación [sincronizada](../../../specs/daily-preventive-analysis/spec.md) por solicitud expresa, con la evidencia de esta lista. Cambio archivado con la evidencia del ensayo local.
