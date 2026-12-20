# Proposal

## Why

Hoy [revisar.ts](../../../packages/agent/src/orquestador/revisar.ts) ejecuta un flujo secuencial fijo donde el modelo de lenguaje solo extrae tramos de texto libre. Para demostrar ante el jurado de Hack CChC 2026 un **agente real con uso de herramientas** (criterios de demostración funcional verificable 30 % y calidad de decisiones técnicas 25 %, según la [ficha de bases v4](../../../docs/investigacion/01-bases-y-estrategia.md)) sin debilitar las reglas de negocio (`RN4`, `RN9`–`RN16`, `RN18`), necesitamos planificar y construir el agente del caso cero (`P-TAB`) sobre un catálogo cerrado de seis herramientas ejecutadas con compuertas deterministas y humanas en servidor.

**Evidencia:** el motor de cobertura ([cobertura.ts](../../../packages/engine/src/cobertura.ts)), la búsqueda y revisión de alternativas ([proposal-review.ts](../../../packages/engine/src/proposal-review.ts), [conformity.ts](../../../packages/engine/src/conformity.ts)), las persistencias transaccionales de S1 y S4 ([review-ptab.ts](../../../packages/db/src/s1/review-ptab.ts), [persist-review.ts](../../../packages/db/src/s4/persist-review.ts), [persist-conformity.ts](../../../packages/db/src/s4/persist-conformity.ts)) y la consulta/validación de S3 ([consulta.ts](../../../packages/agent/src/consulta.ts), [validar.ts](../../../packages/agent/src/validar.ts)) ya existen en el repositorio, y el AI SDK de Vercel (`ai` `^7.1.15` + `@ai-sdk/anthropic` `^4.0.125`, con `tool()` y `generateText` con `stopWhen`) ya está instalado en [packages/agent/package.json](../../../packages/agent/package.json), donde lo usa el intérprete de S3.

**Hipótesis [R]:** envolver esas piezas deterministas ya probadas en seis herramientas acotadas dentro de un bucle limitado (`stopWhen: isStepCount(6)`) permite demostrar autonomía real (*razonar → invocar herramienta → observar → responder*) con traza auditable en SQLite, sin dependencias adicionales a las ya instaladas y sin abrir vectores de *prompt injection* o cambios unilaterales de plan. No está probado en vivo todavía.

## What Changes

- Definir la capacidad `agent-tools` con un catálogo cerrado de seis herramientas en `packages/agent`:
  1. `contactar_proveedores`: consulta deduplicada al proveedor por línea y revisión (`S3`).
  2. `interpretar_respuesta_proveedor`: extracción y validación determinista de compromisos desde texto libre (`S3`), conservando el texto original e ignorando instrucciones ajenas.
  3. `evaluar_cuadrillas`: cálculo determinista de cobertura y déficit por bloque horario `TB1`–`TB4` (`S1` en `@reagenda/engine`).
  4. `redistribuir_carga`: propuesta de frente elegible y **corrección de terreno del paso 5** (piso 4 bloqueado → invalida propuesta previa y recalcula piso 6 manteniendo el plan v1, `S4`).
  5. `confirmar_propuesta`: compuerta humana obligatoria en servidor que exige aprobación vigente del jefe de terreno (`site_manager`) y conformidad verificada del subcontratista (`subcontractor`) antes de crear la versión 2 del plan y reservar perfiles (`S4`).
  6. `notificar_usuarios`: emisión deduplicada de avisos internos a destinatarios autorizados según la tabla de F3 (`S1`/`S5`).
- Construir un ejecutor de agente con bucle acotado (`stopWhen: isStepCount(8)`, y corte temprano `hasToolCall("redistribuir_carga")` en «Revisar ahora» con paralelismo por etapas seguras) usando `tool()` y `generateText` del AI SDK (`ai` + `@ai-sdk/anthropic`), con el modelo inyectable (`MockLanguageModelV4` de `ai/test`) para pruebas deterministas sin red.
- Registrar cada invocación de herramienta y su resultado o bloqueo en `AuditEventRecord` (`S5`, SQLite con Prisma) para reconstruirlo tras reinicio en la vista de administración (paso 9).
- Conectar el ejecutor agéntico al flujo de revisión (`POST /api/reviews`) y al chat interactivo (`POST /api/conversation/messages`) manteniendo compatibilidad con `GET /api/conversation`, `GET /api/inbox`, `POST /api/proposals/[proposalId]/decision` y la sesión verificada de `demo-role-access`.
- Presentar en el chat de terreno (`/chat`) solo lenguaje natural de obra sin códigos internos ni mensajes redundantes tras «Revisar ahora» (junto con el indicador de carga progresivo `AgentWorkingMessage`), y mostrar el detalle de cada herramienta ejecutada o bloqueada (`action: "tool:*"`) en la auditoría de administración (`/admin`, `HistoryTimeline`) reconstruida desde `AuditEventRecord`.
- **Exclusiones:** no se agregan herramientas para emitir/aprobar OC, cambiar materiales especificados (`RN16`), pausar/reanudar/reiniciar la obra ni enviar mensajes fuera de la aplicación; no se instalan dependencias adicionales al AI SDK ya presente; no se crea tabla Prisma nueva para trazas de tools en el caso cero; no se cubren todavía `P-CER`, `P-PIN`, `P-MOL`, `S6`, `S7` ni `S10`.

## Capabilities

### New Capabilities

- `agent-tools`: catálogo cerrado de seis herramientas del agente, ejecución en bucle acotado con validación Zod, compuerta humana de servidor en acciones de decisión, protección contra instrucciones incrustadas, respeto de pausa y trazabilidad auditable por invocación.

### Modified Capabilities

Ninguna publicada en `openspec/specs/`.

## Impact

- **Código afectado (en fase de aplicación posterior):** `packages/agent/src/` (catálogo de tools, esquemas Zod de entrada/salida, runner acotado, trazabilidad y pruebas) y puntos de entrada de `packages/app-web/src/app/api/` (`reviews` y corrección de terreno si se expone por chat/orquestador).
- **Cambios OpenSpec relacionados:** detalla y operacionaliza la propuesta de herramientas introducida en [coordinate-material-shortage](../coordinate-material-shortage/design.md) (plan `2.6` / tarea `2.4`), consume el cálculo y aviso de [monitor-partida-readiness](../archive/2026-12-20-monitor-partida-readiness/design.md) y respeta la autenticación de servidor vigente en [demo-role-access](../../specs/demo-role-access/spec.md).
- **Contratos y persistencia:** reutiliza [schema.prisma](../../../packages/db/prisma/schema.prisma) (`AuditEventRecord`, `InternalNotice`, `DeliveryCommitmentRecord`, `AlternativeProposalRecord`, `DecisionEventRecord`, `Work`) y los tipos de [v1.1.ts](../../../packages/db/src/contracts/v1.1.ts) / [v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) sin migraciones obligatorias de esquema para el caso cero.
- **Dependencias:** ninguna adicional. `ai` `^7.1.15`, `@ai-sdk/anthropic` `^4.0.125` y `zod` `^4.6.7` ya están declarados en `packages/agent/package.json`; el equipo reemplazó `@anthropic-ai/sdk` por el AI SDK el 2026-12-19.
