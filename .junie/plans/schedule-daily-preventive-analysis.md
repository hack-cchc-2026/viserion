---
sessionId: session-261219-230151-1i6d
---

# Requisitos

### Objetivo
Actualizar el guion del caso cero para que el primer aviso preventivo tenga un disparador real: una corrida diaria a las 07:00 de `America/Santiago`, iniciada por BullMQ y enviada mediante un único `POST` por lote a una ruta autenticada de servicio. La ruta enumerará todos los registros `Work` y solicitará el análisis preventivo de cada obra.

### Alcance
- Cambiar la fila 1 de `docs/PLAN-MVP-CASO-CERO.md`: el reloj deja de presentarse como botón y pasa a ser una programación diaria; conservar la interacción manual solo si sigue siendo un disparador independiente del flujo.
- Crear el cambio OpenSpec `schedule-daily-preventive-analysis` con una capacidad nueva para el trigger diario y el contrato de activación del análisis.
- Añadir un paquete BullMQ ejecutable desde `packages/`; el patrón `packages/*` de `pnpm-workspace.yaml` ya lo incluye, por lo que no se requiere duplicar esa entrada.
- El scheduler envía un único `POST` por lote. La API autentica al servicio, enumera todos los registros `Work`, ejecuta cada obra y devuelve un resultado distinguible por obra.
- Mantener las compuertas existentes: la pausa bloquea acciones; la rutina automática no puede confirmar propuestas ni cambiar el plan sin la aprobación humana y la conformidad exigidas.

### Exclusiones y supuestos
- No se incorpora Kubernetes ni se envían mensajes externos a proveedores o usuarios.
- «Todas las obras» significa todos los registros `Work` persistidos: hoy no existe un campo de obra activa que permita filtrar otro conjunto.
- El tick global de las 07:00 usa `America/Santiago`, como en la opción de POST por lote elegida. No se crean programaciones independientes por `Work.timezone`.
- No se agrega una tabla de ejecución diaria: Redis conserva el estado de cola; `Work`, `InternalNotice` y `AuditEventRecord` mantienen los datos operativos existentes. El resultado del lote es respuesta/log operativo, no un registro persistente nuevo.
- No se editará ningún archivo hasta resolver o revisar los conflictos y cambios ya presentes en el área de trabajo.

# Diseño técnico

### Implementación actual y patrones
- Monorepo pnpm/Node 24. `pnpm-workspace.yaml` ya incluye `packages/*`; el `Dockerfile` sí copia manifiestos de paquetes explícitamente antes de instalar dependencias, así que debe conocer el nuevo manifiesto.
- `packages/app-web/src/app/api/reviews/route.ts` compone `reviewPtabDispatch`, `reviewSupplyRestrictions` y `revisarObra(..., usarHerramientas: true)`, pero exige sesión de `admin` o `site_manager`. `POST /api/worksite/review` solo ejecuta las dos revisiones de S1; no inicia por sí solo consulta, interpretación y propuesta.
- `packages/agent/src/orquestador/revisar.ts` respeta pausa, deduplica consultas por obra/línea/revisión y mantiene el movimiento del plan bajo compuertas humanas. `reviewPtabDispatch` en `packages/db/src/s1/review-ptab.ts` está fijado a `REQ-PTAB` y devuelve `422` cuando esa rama no aplica; `reviewSupplyRestrictions` en `packages/db/src/s1/review-supplies.ts` evalúa requerimientos de forma general.
- `Work` en `packages/db/prisma/schema.prisma` aporta `workId`, `timezone` y `agentPaused`. La validación entre servicios deberá relacionarse con `packages/app-web/src/lib/contracts/v1.1.schemas.ts` y los tipos compartidos de `packages/db/src/contracts/v1.1.ts`; no hay modelo Prisma de ejecución diaria.
- No hay Redis/BullMQ en dependencias o infraestructura visible. `docker-compose.yml` ejecuta solo `web`; producción Coolify documenta una sola aplicación web. La arquitectura dibuja ya el reloj diario en `docs/arquitectura/diagrama/reagenda.json`, pero no existe su runtime.

### Decisiones de diseño
- Ejecutar `@reagenda/scheduler` como proceso de servicio separado: un tick BullMQ diario a las 07:00 `America/Santiago` produce un trabajo de lote; el worker realiza un solo `POST` a una ruta interna nueva, propuesta como `POST /api/internal/daily-analysis`.
- La ruta interna valida credencial de servicio desde configuración, no acepta actor/rol de una petición y delega en una única función de orquestación del dominio. No reutilizar la sesión de Carla/Ana ni duplicar la composición del endpoint humano.
- La ruta enumera `Work` y procesa las obras secuencialmente; devuelve estados por obra y continúa ante una obra pausada, una rama no aplicable o un fallo individual. La rama de despacho específica de P-TAB solo se considera aplicable cuando la obra tenga el requerimiento correspondiente; no debe convertir un `422` de esa rama en fallo de todo el lote. El análisis genérico y la coordinación deben quedar respaldados por la finalización verificada de los cambios upstream.
- El contrato request/response del endpoint se valida con Zod en el límite de `app-web` y se tipa de forma compartida. Los datos de negocio continúan leyendo y escribiendo los modelos existentes; el payload de cola y el resumen de ejecución no se presentan como persistidos en Prisma.
- Agregar Redis y el proceso scheduler a Compose y describir su configuración de producción en Coolify. No desplegar ni abrir conexiones externas como parte de la planificación.

### Flujo

```mermaid
graph LR
  S[Scheduler 07:00 America/Santiago] --> Q[Redis BullMQ]
  Q --> W[Worker de lote]
  W -->|POST autenticado| API[Endpoint interno]
  API --> O[Enumerar y procesar Work]
  O --> A[Orquestador preventivo S1 S3 S4]
  A --> DB[(SQLite Prisma)]
  A --> R[Resultado por obra]
  R --> W
```

### Dependencias y riesgos
- `coordinate-material-shortage` mantiene pendientes el bucle agéntico 2.4 y la integración 3.1–3.2; `monitor-partida-readiness` sigue siendo propuesta y no aparece en `openspec/specs/`. La activación diaria debe depender de que el flujo upstream esté implementado y probado, no de que existan sus documentos.
- `docs/PLAN-MVP-CASO-CERO.md`, `docs/DEFINICION-FUNCIONAL.md`, `docs/coding-and-architecture-rules.md` y varias rutas TypeScript tienen cambios/conflictos reportados por Git. Resolverlos y revisar índice/diff antes de tocar esos archivos; preservar trabajo preexistente.
- Un POST por lote concentra duración y errores. La respuesta debe identificar resultados parciales por `workId`, el scheduler debe distinguir fallos HTTP recuperables y el diseño debe probar reintentos sin repetir consultas/avisos ya persistidos.
- El MCP Context7 no está disponible en las herramientas de esta sesión; la API/versionado exactos de BullMQ y su configuración deben verificarse con Context7 antes de implementar o instalar la dependencia.

# Validación

### Escenarios automatizables
- El scheduler registra una sola recurrencia diaria a las 07:00 `America/Santiago`, conserva la ejecución ante reinicios del proceso y hace un único POST por tick; una ejecución de prueba no espera a las 07:00 reales.
- El endpoint rechaza llamadas sin credencial de servicio y valida el request/response; la autenticación no habilita rol humano ni permite suministrar `actorId` o `role` desde el cuerpo.
- Un lote procesa cada `Work`; una obra pausada queda informada sin acciones, una falla o rama P-TAB no aplicable no impide revisar las demás y los estados de respuesta corresponden a los efectos persistidos.
- Repetir un trabajo no duplica avisos ni consultas para la misma revisión. El agente no ejecuta `confirmar_propuesta` ni modifica versión de plan sin ambas conformidades humanas.
- Prueba de integración local con Redis, scheduler y web; validar también el arranque de los contenedores y la configuración requerida para Coolify, sin desplegar producción.

### Controles del repositorio
- Ejecutar pruebas específicas del nuevo paquete y de las rutas/orquestador afectadas, además de `pnpm typecheck`, `pnpm lint` y `openspec validate --all --strict`.
- Revisar `git status`, índice y diff al cierre; no marcar tareas upstream como completas sin evidencia de ejecución.
- Revisión Hack CChC acotada al disparador demostrable y a decisiones técnicas: el criterio de demo funcional pesa 30 % y el criterio de decisiones técnicas 25 % en la matriz local; el scheduler por sí solo no prueba una corrida de punta a punta.

# Delivery Steps

### ✓ Step 1: Actualizar el plan del caso cero y formalizar la propuesta OpenSpec
La documentación distingue el disparador diario real de la revisión manual y el alcance queda especificado como una propuesta OpenSpec revisable.
- Tras resolver los conflictos actuales y revisar el índice/diff, cambiar la fila 1 de `docs/PLAN-MVP-CASO-CERO.md` para indicar el tick diario a las 07:00 y el POST que inicia el flujo.
- Crear `openspec/changes/schedule-daily-preventive-analysis/` con propuesta, spec delta, diseño y tareas; definir el POST por lote, todos los registros `Work`, controles de pausa, duplicados, resultados parciales y dependencia de los cambios upstream.
- Actualizar `docs/DEFINICION-FUNCIONAL.md` y su registro con el nuevo disparador pendiente, y alinear `docs/coding-and-architecture-rules.md` con el reloj BullMQ.
- Actualizar la fuente `docs/arquitectura/diagrama/reagenda.json` y regenerar la vista Mermaid siguiendo su README; no editar vistas generadas manualmente.

### ✓ Step 2: Añadir el paquete BullMQ y su runtime Redis
Un proceso scheduler ejecutable publica un lote diario en BullMQ y puede levantarse con el entorno local y de producción.
- Crear `packages/scheduler` con manifiesto, configuración, registro de recurrencia, worker HTTP y pruebas con tiempo controlado.
- Agregar BullMQ mediante pnpm y scripts raíz para desarrollo/operación; `pnpm-workspace.yaml` ya descubre `packages/*`, por lo que no requiere una modificación redundante.
- Actualizar `Dockerfile` para incluir el manifiesto scheduler antes de instalar dependencias; agregar Redis y scheduler a `docker-compose.yml`.
- Documentar en `infra/coolify/README.md` las variables/secrets y el servicio Redis requerido en producción; no crear credenciales ni desplegar.

### ✓ Step 3: Implementar el endpoint interno por lote y conectar el orquestador
El POST autenticado inicia el análisis preventivo de cada obra sin depender de una sesión humana ni detener todo el lote por una obra individual.
- Añadir una ruta como `packages/app-web/src/app/api/internal/daily-analysis/route.ts` y una guarda de servicio en `packages/app-web/src/lib/auth`; rechazar credenciales inválidas y no aceptar identidad de actor desde el request.
- Definir y validar los contratos en `packages/app-web/src/lib/contracts/v1.1.schemas.ts`, relacionados con los tipos de `packages/db/src/contracts/v1.1.ts` y los modelos existentes de `schema.prisma`; declarar explícitamente que no se agrega persistencia para el job.
- Encapsular la orquestación diaria en `packages/agent` reutilizando el flujo de `revisarObra`, avisos y consultas existentes, procesando `Work` en secuencia con resultados por obra.
- Tratar `agentPaused`, la no aplicabilidad de `reviewPtabDispatch` fuera de P-TAB y los errores por obra sin saltarse las compuertas humanas ni detener las obras restantes.

### ✓ Step 4: Conectar scheduler y validar reintentos y flujo completo
Un tick BullMQ de prueba recorre Redis, el POST interno y el flujo de análisis con resultados verificables por obra.
- Conectar el worker al endpoint mediante configuración de URL/credencial, con timeout y política explícita para errores HTTP recuperables y fallos parciales.
- Probar un lote con P-TAB, otra obra, una obra pausada y un fallo aislado; comprobar avisos/consultas no duplicados y plan sin cambios autónomos.
- Ejecutar pruebas de paquetes afectados, typecheck, lint y `openspec validate --all --strict`; revisar el diff completo y dejar intactos los cambios preexistentes.
- No desplegar producción ni sincronizar/archivar OpenSpec hasta autorización y verificación humana.
