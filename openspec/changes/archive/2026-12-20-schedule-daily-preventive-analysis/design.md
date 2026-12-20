# Design

## Context

See `proposal.md` for the motivation and `specs/daily-preventive-analysis/spec.md` for observable requirements. El monorepo pnpm usa Node 24, `packages/*` ya forma parte del workspace y la API Next.js y el agente acceden a SQLite mediante Prisma. `Work` tiene `timezone` y `agentPaused`, pero no estado activo; la corrida global incluye todos los registros persistidos y usa `America/Santiago`.

La ruta humana `POST /api/reviews` valida sesión y rol, compone revisiones S1 y `revisarObra`; el orquestador actual solo admite actores `admin`/`site_manager`, ejecuta `reviewPtabDispatch` y usa el modo autónomo `review`, donde la herramienta del servidor bloquea `confirmar_propuesta`. La rama de despacho es específica de P-TAB y devuelve 422 si no encuentra su requerimiento. `reviewSupplyRestrictions` sí evalúa requerimientos de forma general.

La implementación del flujo aguas arriba no se da por terminada por existir su propuesta: `coordinate-material-shortage` mantiene tareas pendientes. La activación diaria debe verificarse contra el código y pruebas integradas antes de declarar cobertura funcional completa.

## Goals / Non-Goals

**Goals:**

- Separar la programación persistente en Redis del proceso web y del estado de negocio en Prisma.
- Reutilizar una sola composición de dominio para la revisión manual y la diaria, con principal técnico de privilegios limitados.
- Delimitar el contrato HTTP, los reintentos, los resultados parciales y el manejo de cada obra.

**Non-Goals:**

- No persistir una entidad de corrida en Prisma, añadir filtro de obra activa, programar por `Work.timezone`, desplegar producción ni contactar proveedores o usuarios externos.
- No sincronizar ni archivar especificaciones antes de implementar y verificar el comportamiento y obtener revisión humana.

## Decisions

1. **Servicio BullMQ separado y programación horaria estable.** Crear `@reagenda/scheduler`, una cola BullMQ y un `Worker` que envía el POST de lote. Al iniciar, registrar o actualizar con un ID estable un Job Scheduler diario con patrón cron de las 07:00 y `tz: "America/Santiago"`; Redis conserva el estado de programación entre reinicios. La documentación actual confirma `upsertJobScheduler` con `pattern` y `tz`. El runtime es ESM nativo, por lo que configura una instancia explícita de `ioredis` desde `REDIS_URL` y establece `maxRetriesPerRequest: null`; BullMQ 6 admite el cliente como peer opcional. Se fijan BullMQ `6.7.16` e ioredis `5.8.2`, versiones compatibles con Node 24 que cumplen la antigüedad mínima sin excepciones automáticas. La recurrencia mantiene la siguiente ejecución, no una acumulación de todos los ticks que pudieran vencer durante una caída prolongada. Se descarta un cron del sistema porque no conserva el estado en la cola y un job por obra porque el alcance acordado es un POST por lote.

2. **Límite de transporte y reintentos.** El worker hace un POST lógico por tick a `POST /api/internal/daily-analysis`, con cuerpo estricto `{}` y credencial Bearer configurada; no manda `workId`, actor ni rol. Usa timeout configurable, concurrencia uno y reintentos BullMQ con backoff exponencial solo para timeout, errores de red y respuestas HTTP transitorias (408, 429 y 5xx). Una respuesta de aplicación válida con fallos individuales se registra por `workId` y completa el trabajo, sin reintentar el lote entero; un POST repetido por timeout o reintento es seguro gracias a la deduplicación persistente por revisión. Credenciales o contratos inválidos no son reintentables. La alternativa de enviar un POST independiente por obra se descarta porque contradice la decisión de lote.

3. **Autenticación de servicio sin sesión ni identidad humana.** La ruta compara el secreto configurado en servidor antes de leer obras y valida el cuerpo con Zod estricto. El contrato de petición/respuesta se tipa junto a los tipos compartidos de `packages/db/src/contracts/v1.1.ts` y se valida en `packages/app-web/src/lib/contracts/v1.1.schemas.ts`. No se añade `actorId` ni `role` al request. La credencial autentica al servicio, no equivale a aprobación humana.

4. **Principal técnico y orquestación compartida.** Añadir en `packages/agent` una entrada de revisión diaria para un principal de servicio construido en el servidor, distinto de `CanonicalRole` y sin permisos de aprobación. Extraer la composición preventiva común para que `POST /api/reviews` y la ruta diaria invoquen el mismo servicio de dominio; la ruta manual conserva su autenticación y actor de sesión. El contexto diario ejecuta en modo `review`; la compuerta de `confirmar_propuesta` ya rechaza ese modo. El catálogo no debe tratar el principal técnico como `admin` o `site_manager`, y las pruebas deben demostrar que no puede corregir decisiones humanas ni confirmar propuestas.

5. **Procesamiento por obra y aplicabilidad de S1.** La ruta obtiene de Prisma todos los `workId` de `Work`, los ordena de forma determinista y los procesa secuencialmente. Cada elemento de la respuesta contiene `workId`, estado (`completed`, `paused` o `failed`) y estado de la rama P-TAB (`completed`, `not_applicable` o `failed`). Solo se omite la rama P-TAB cuando la obra no tenga el requerimiento `REQ-PTAB-PLANCHAS`; otras inconsistencias de esa rama se informan para esa obra y no detienen el lote. Se ejecuta también la revisión genérica de suministros y el flujo de agente que esté implementado y verificado. Fallos inesperados quedan aislados a la obra actual.

6. **Persistencia operacional.** Prisma `Work` es la fuente de pertenencia al lote y de `agentPaused`; `InternalNotice` y `AuditEventRecord` conservan los efectos de negocio existentes, con sus claves de deduplicación. Los contratos en `v1.1.ts` y los esquemas Zod describen el intercambio, no añaden almacenamiento. BullMQ/Redis conserva trabajos y recurrencia; resumen y resultado son respuesta HTTP y log operacional, no una nueva tabla de ejecución diaria.

7. **Infraestructura de operación.** Compose incorpora Redis con volumen y el proceso scheduler; el contenedor de web recibe la URL y credencial del endpoint, y el scheduler recibe `REDIS_URL`, URL interna, secreto y timeout. Coolify documenta el servicio Redis privado y los secretos equivalentes, sin generar valores ni desplegar. No se modifica la lista de paquetes de `pnpm-workspace.yaml`, cuyo patrón `packages/*` ya incluye el nuevo paquete; se declara `msgpackr-extract` no permitido para scripts porque es un acelerador opcional y no se autoriza compilarlo.

## Risks / Trade-offs

- **Un lote secuencial puede exceder el timeout al crecer el número de obras** → configurar timeout por entorno y registrar duración/resultado por `workId`; escalar el diseño solo con evidencia, no abrir fan-out sin acuerdo.
- **Una caída prolongada de Redis o del worker puede retrasar o saltar ticks intermedios** → mantener Redis persistente, registrar fallos terminales y documentar que no hay reproducción ilimitada de jornadas perdidas.
- **Un timeout HTTP puede ocurrir después de que la API haya escrito** → conservar deduplicación por obra, línea y revisión y probar un POST repetido.
- **Una credencial de servicio filtrada permitiría iniciar análisis** → guardar el secreto solo en la configuración de Coolify/entorno, transmitirlo por red privada y rechazar la llamada antes de acceder a Prisma.
- **`Work` no distingue obras activas** → incluir todos los registros, como acordado, e informar explícitamente que no se filtra por estado inexistente.
- **El flujo upstream podría no estar completo** → no presentar el scheduler como demo de punta a punta hasta probar cambios, avisos y controles en SQLite; mantener la dependencia visible en las tareas.

## Migration Plan

1. Implementar y probar contratos, orquestación de dominio y ruta interna sin modificar el esquema Prisma.
2. Añadir Redis y el scheduler al entorno local; probar recurrencia con tiempo controlado, reintentos, autenticación y lote parcial.
3. Documentar para Coolify URL privada, persistencia de Redis y variables/secrets requeridos; el operador los configura tras autorización.
4. Para rollback, detener el scheduler y conservar la API interna solo mientras sea necesaria para pruebas. No se requiere migración ni rollback de datos en Prisma; el estado de la cola se retira únicamente después de detener el worker y confirmar que no quedan trabajos que deban conservarse.

## Open Questions

Ninguna que cambie el contrato o la arquitectura acordada. El valor concreto de timeout y los intentos/backoff se definirán en configuración con pruebas de carga local del lote, sin variar el criterio de reintento.