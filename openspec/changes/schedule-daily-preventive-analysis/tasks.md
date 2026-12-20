# Tasks

## 1. Documentación y arquitectura

- [ ] 1.1 **P0; responsable sugerido: producto + integración.** Actualizar la fila 1 de `docs/PLAN-MVP-CASO-CERO.md` para mostrar el tick diario de las 07:00 `America/Santiago` y el POST por lote, manteniendo «Revisar ahora» como disparador manual independiente; verificar la tabla y confirmar que no se alteraron filas no relacionadas.
- [ ] 1.2 **P0; responsable sugerido: producto + arquitectura.** Actualizar `docs/DEFINICION-FUNCIONAL.md` y su registro, además de `docs/coding-and-architecture-rules.md`, distinguiendo el disparador propuesto del comportamiento vigente; verificar consistencia con el delta y las fuentes de RN/componentes.
- [ ] 1.3 **P0; responsable sugerido: arquitectura.** Actualizar `docs/arquitectura/diagrama/reagenda.json` para mostrar scheduler BullMQ, Redis, POST interno y ruta manual separada; corregir la ruta y raíz del generador, regenerar Mermaid con `node docs/arquitectura/diagrama/sincronizar.mjs` y ejecutar `--check`. Si el HTML generado mantiene desfases, dejarlo intacto hasta autorización expresa para ejecutar Archify y no declarar sincronizadas ambas vistas.

## 2. Contrato y orquestación de dominio

- [ ] 2.1 **P0; responsable sugerido: agente/S3 + integración.** Verificar en código y pruebas el flujo upstream `monitor-partida-readiness` y `coordinate-material-shortage` que invocará el tick; registrar evidencia y brechas concretas, sin marcar tareas upstream como completas ni activar capacidades sin prueba.
- [ ] 2.2 **P0; responsable sugerido: contratos/S0 + API.** Añadir los tipos de petición `{}` y respuesta por obra a `packages/db/src/contracts/v1.1.ts`, junto a esquemas estrictos en `packages/app-web/src/lib/contracts/v1.1.schemas.ts`; probar rechazo de campos `actorId`/`role`, resultados completos y estados P-TAB, explicando que no hay persistencia de job en `schema.prisma`.
- [ ] 2.3 **P0; responsable sugerido: agente/S3.** Incorporar en `packages/agent` un principal técnico interno limitado a `review`, sin convertirlo en rol humano; probar que pausa, autorización humana y deduplicación se conservan y que el principal no puede confirmar propuestas, corregir decisiones humanas ni cambiar el plan.
- [ ] 2.4 **P0; responsable sugerido: agente/S3 + API.** Extraer una única composición de revisión preventiva reutilizable por el endpoint manual y el servicio diario, sin reutilizar sesión ni duplicar la ruta; probar la revisión genérica de suministros y que P-TAB solo se omita cuando su requerimiento no aplique.

## 3. Endpoint interno por lote

- [ ] 3.1 **P0; responsable sugerido: API/seguridad.** Añadir guarda de servicio y `POST /api/internal/daily-analysis` con secreto de entorno, autenticación antes del acceso a Prisma y validación request/response; probar credencial ausente, inválida, válida y cuerpo con identidad no permitida.
- [ ] 3.2 **P0; responsable sugerido: API/integración.** Enumerar todos los `Work` de Prisma sin filtro de actividad, procesarlos secuencialmente y responder por `workId` con estados `completed`, `paused` o `failed` y aplicabilidad P-TAB; probar varias obras, pausa, error aislado, requerimiento P-TAB ausente y continuidad del lote.

## 4. Scheduler y Redis

- [ ] 4.1 **P0; responsable sugerido: runtime/operación.** Crear `packages/scheduler` y agregar BullMQ e ioredis con pnpm, preservando el patrón existente `packages/*`; mantener la antigüedad mínima sin excepciones automáticas y denegar el build opcional `msgpackr-extract`; verificar instalación reproducible y scripts de desarrollo/operación.
- [ ] 4.2 **P0; responsable sugerido: runtime/operación.** Registrar un Job Scheduler con ID estable, patrón diario `0 0 7 * * *` y `tz: "America/Santiago"`; probar con reloj controlado que se registra una sola recurrencia y que el reinicio no crea otra.
- [ ] 4.3 **P0; responsable sugerido: runtime/integración.** Implementar worker de concurrencia uno que envíe un único POST lógico por corrida, con timeout configurable, credencial de entorno y reintentos/backoff solo para fallos HTTP recuperables; probar errores de red, 4xx no recuperables, 5xx reintentables y respuesta parcial sin reintentar obras exitosas.
- [ ] 4.4 **P0; responsable sugerido: runtime/operación.** Actualizar `Dockerfile`, `docker-compose.yml` e `infra/coolify/README.md` para Redis persistente y servicio scheduler, documentando URL privada y variables/secrets requeridos sin generar secretos ni desplegar; verificar arranque y configuración local.

## 5. Integración y cierre

- [ ] 5.1 **P0; responsable sugerido: equipo de desarrollo.** Ejecutar prueba local controlada desde BullMQ/Redis hasta el endpoint y la base SQLite con una obra P-TAB, otra sin esa rama, una pausada y un fallo aislado; repetir un POST para verificar que avisos y consultas no se duplican y que el plan no cambia sin conformidad humana.
- [ ] 5.2 **P0; responsable sugerido: equipo de desarrollo.** Ejecutar pruebas específicas, `pnpm typecheck`, `pnpm lint` y `openspec validate --all --strict`; revisar estado, índice y diff, conservar intactos los conflictos ajenos e informar qué flujo upstream sigue sin evidencia de punta a punta.
- [ ] 5.3 **P0; responsable sugerido: revisión Hack CChC + equipo.** Revaluar el criterio de demostración funcional (30 %) y decisiones técnicas (25 %) con la ruta diaria y su evidencia; no afirmar demo completa hasta observar el efecto real por obra, un bloqueo y la aprobación humana.

## Workflow follow-up

- No sincronizar a `openspec/specs/` ni archivar este cambio hasta verificar la implementación, obtener revisión humana y autorización expresa.