# Design

## Context

Ver [proposal.md](proposal.md) para la motivación y evidencia. El repositorio ya implementa las piezas deterministas del caso cero (`P-TAB`, lunes 14 de diciembre de 2026 en `America/Santiago`):
- S0 ([worksite-service.ts](../../../packages/db/src/s0/worksite-service.ts)) carga y reinicia `P-TAB` en SQLite con Prisma.
- S1 ([cobertura.ts](../../../packages/engine/src/cobertura.ts) y [review-ptab.ts](../../../packages/db/src/s1/review-ptab.ts)) calcula cobertura por bloque y persiste `InternalNotice`.
- S3 ([consulta.ts](../../../packages/agent/src/consulta.ts), [extraer.ts](../../../packages/agent/src/extraer.ts), [validar.ts](../../../packages/agent/src/validar.ts), [vigencia.ts](../../../packages/agent/src/vigencia.ts), [persistencia.ts](../../../packages/agent/src/persistencia.ts)) prepara consultas deduplicadas y valida compromisos.
- S4 ([proposal-review.ts](../../../packages/engine/src/proposal-review.ts), [conformity.ts](../../../packages/engine/src/conformity.ts), [persist-review.ts](../../../packages/db/src/s4/persist-review.ts), [persist-conformity.ts](../../../packages/db/src/s4/persist-conformity.ts), [decision-service.ts](../../../packages/app-web/src/lib/s4/decision-service.ts)) evalúa frentes elegibles, procesa correcciones y persiste la doble conformidad.
- `@anthropic-ai/sdk` `^1.23.0` y `zod` `^4.6.7` ya están instalados en [packages/agent/package.json](../../../packages/agent/package.json) y exponen `betaZodTool` (`@anthropic-ai/sdk/helpers/beta/zod`) y `client.beta.messages.toolRunner` con `max_iterations`.

## Goals / Non-Goals

**Goals:**
- Exponer un módulo de agente en `packages/agent/src/tools/` que registre exactamente seis herramientas tipadas con Zod v4 (`betaZodTool`) y las ejecute mediante un bucle acotado (`max_iterations = 6` por defecto).
- Garantizar que toda regla de negocio crítica (`RN2`–`RN5`, `RN9`–`RN16`, `RN18`–`RN21`) siga ejecutándose en código determinista y en transacciones SQLite, nunca delegada al criterio libre del modelo.
- Inyectar `db`, `workId`, `actor` autenticado por servidor y `cliente` mediante cierre léxico (*closure*) al instanciar las herramientas, de modo que el modelo **no pueda falsificar identidad, rol ni obra**.
- Registrar cada invocación de herramienta y su resultado o bloqueo en `AuditEventRecord` para reconstruirlo tras reinicio.
- Permitir pruebas automatizadas 100 % deterministas sin red inyectando un corredor/modelo simulado además del ensayo real contra la API de Anthropic.

**Non-Goals:**
- No instalar AI SDK ni ninguna dependencia externa nueva.
- No agregar tablas Prisma nuevas para trazas de herramientas en el caso cero.
- No otorgar al modelo herramientas para emitir/aprobar OC, sustituir materiales (`RN16`), pausar/reanudar/reiniciar la obra ni enviar mensajes fuera de la aplicación.
- No reemplazar los endpoints deterministas existentes de `POST /api/proposals/[proposalId]/decision` como vía única de aprobación humana en la bandeja; la herramienta `confirmar_propuesta` reutiliza exactamente las mismas compuertas transaccionales.

## Decisions

### 1. Uso nativo de `@anthropic-ai/sdk` (`betaZodTool` + `beta.messages.toolRunner`)
- **Decisión:** definir las 6 herramientas con `betaZodTool` (Zod v4) y ejecutar el bucle con `client.beta.messages.toolRunner({ model, max_tokens, system, messages, tools, max_iterations })`, encapsulado tras una interfaz de corredor inyectable para pruebas sin red.
- **Alternativa descartada:** instalar Vercel AI SDK o escribir un parser manual de bloques `tool_use` desde cero. Se descarta para evitar nuevas dependencias (requiere autorización en `AGENTS.md`), aprovechar la validación automática de argumentos con Zod v4 y conservar el mismo SDK que ya usa [extraer.ts](../../../packages/agent/src/extraer.ts).
- **Contingencia de modelo (plan `1.5`):** si `ANTHROPIC_API_KEY` falta, el modelo devuelve `APIError`/`refusal`, ocurre timeout o se agota `max_iterations` sin cerrar el turno, el ejecutor devuelve un resultado controlado (`ok: false, status: 503`) sin dejar mutaciones parciales.

### 2. Contexto de servidor inyectado (nunca en el `inputSchema` del modelo)
- **Decisión:** cada corrida construye las 6 herramientas ligadas a un `ContextoEjecucionAgente`:
  - `db: PrismaClient`
  - `cliente: Anthropic`
  - `workId: string` (derivado de la sesión autenticada)
  - `actor: { actorId: string; role: CanonicalRole }` (derivado de `resolveChatActor`/`requireSession()`, nunca recibido como argumento del LLM)
  - `subcontractorConfirmation?: { actorId: string; confirmedAt: string; reason?: string }` (presente **solo** cuando el servidor recibe la conformidad explícita del entorno controlado de Luis, nunca en una corrida autónoma)
  - `mode: "review" | "terrain_correction" | "confirm"`
- **Motivo:** elimina la posibilidad de escalamiento de privilegios o *prompt injection* donde el modelo pase `role: "site_manager"` o `role: "subcontractor"`.

### 3. Catálogo cerrado y contratos de las 6 herramientas

| Herramienta | `inputSchema` (Zod v4 — parámetros del modelo) | Servicio interno que envuelve | Salida JSON estructurada (string) y efectos | Compuertas duras |
|---|---|---|---|---|
| `contactar_proveedores` | `{ lineId: z.string().min(1) }` | `prepararConsulta` + `registrarDecision` ([consulta.ts](../../../packages/agent/src/consulta.ts), [persistencia.ts](../../../packages/agent/src/persistencia.ts)) | `{ status: "enviada" \| "duplicada" \| "omitida" \| "bloqueada_pausa", lineId, clave?, mensaje? }` | `RN9` (clave única en `AuditEventRecord`), `RN11` (sin contacto deriva a `deadlineOwnerId`), `RN18` (pausa). |
| `interpretar_respuesta_proveedor` | `{ lineId: z.string().min(1), rawMessage: z.string().min(1), messageId: z.string().min(1), receivedAt?: z.string() }` | `extraerTramos` + `validarCompromiso` + `decidirLlegada` + transacción de `Work` y `DeliveryCommitmentRecord` ([extraer.ts](../../../packages/agent/src/extraer.ts), [validar.ts](../../../packages/agent/src/validar.ts)) | `{ status: "confirmado" \| "por_aclarar" \| "duplicado" \| "desfasado" \| "bloqueada_pausa", tranches, clarificationReason?, ignoredInstructionsCount, revision }` | `RN4` (stock físico intacto), `RN10` (saldo abierto, unidad, fecha inequívoca, respaldo literal en el texto; instrucciones ajenas ignoradas y registradas), `RN18`. |
| `evaluar_cuadrillas` | `{ lineId: z.string().min(1) }` | `evaluarLinea` ([evaluacion.ts](../../../packages/agent/src/orquestador/evaluacion.ts)) → `calcularCobertura` ([cobertura.ts](../../../packages/engine/src/cobertura.ts)) | `{ workItemId, revision, readiness, totalShortageQuantity, physicalStockOnHand, shortages[], concurrentDemands[] }` | Cálculo puro sin mutación (`RN2`–`RN5`, `RN19`–`RN21`). Si falta compromiso vigente, calcula solo con stock físico. |
| `redistribuir_carga` | `{ workItemId: z.string().min(1), blockedFrontId?: z.string().min(1), correctionReason?: z.string().min(1), proposalId?: z.string().min(1) }` | **Sin `blockedFrontId`:** `proposeAlternative` ([proposal-review.ts](../../../packages/engine/src/proposal-review.ts)) + creación idempotente de `AlternativeProposalRecord`. **Con `blockedFrontId` (paso 5):** `reviewProposal` (`action: "corregir"`) + `persistProposalReview` ([persist-review.ts](../../../packages/db/src/s4/persist-review.ts)). | `{ status: "propuesta_creada" \| "recalculada_tras_correccion" \| "sin_alternativa" \| "bloqueada_rol" \| "bloqueada_pausa", proposalId?, recommendedFrontId, alternatives[], planVersion }` | `RN12` (elegibilidad completa), `RN15` (corrección invalida propuesta previa y sube revisión), `RN16` (nunca sustituye material), `RN18` (pausa). Para corrección exige `actor.role === "site_manager"` del contexto de servidor. Mantiene siempre `planVersion` intacta. |
| `confirmar_propuesta` | `{ proposalId: z.string().min(1), action: z.enum(["aprobar_terreno", "confirmar_subcontratista", "rechazar_terreno"]), selectedFrontId?: z.string(), reason: z.string().min(1) }` | **Aprobar/Rechazar:** `reviewProposal` + `persistProposalReview` ([persist-review.ts](../../../packages/db/src/s4/persist-review.ts)). **Confirmar cuadrilla:** `confirmProposal` ([conformity.ts](../../../packages/engine/src/conformity.ts)) + `persistConfirmedConformity` ([persist-conformity.ts](../../../packages/db/src/s4/persist-conformity.ts)). | `{ status: "espera_conformidad" \| "plan_v2_aplicado" \| "rechazada" \| "bloqueada_autorizacion" \| "bloqueada_pausa" \| "conflicto", planVersion, proposalStatus, reason }` | **Compuerta humana de servidor:** en `mode === "review"` o sin credenciales verificadas del rol requerido (`site_manager` para aprobar/rechazar; `subcontractorConfirmation` verificada + aprobación previa en DB para confirmar cuadrilla), **rechaza inmediatamente** con `bloqueada_autorizacion`, registra en `AuditEventRecord` y conserva Plan v1 (`RN13`, `RN14`, `RN15`, `RN18`). |
| `notificar_usuarios` | `{ kind: z.enum(["despacho_sin_confirmar", "solicitud_conformidad", "plan_actualizado"]), workItemId: z.string().min(1), proposalId?: z.string().min(1) }` | `reviewPtabDispatch` ([review-ptab.ts](../../../packages/db/src/s1/review-ptab.ts)) para `despacho_sin_confirmar`; `InternalNotice` deduplicado para `solicitud_conformidad` y `plan_actualizado`. | `{ status: "enviada" \| "duplicada" \| "bloqueada_requisito" \| "bloqueada_pausa", noticeId?, recipientRole? }` | Destinatarios fijos según tabla F3 y directorio de la obra (`RN11`); deduplicación `RN9`; pausa `RN18`; `plan_actualizado` bloqueado si no existe propuesta en estado `"aplicada"` (`RN14`); `solicitud_conformidad` bloqueado si no está en `"espera_conformidad"`. |

### 4. Relación explícita con `schema.prisma` y `v1.1.schemas.ts`

| Dato / intercambio | Persistencia en [schema.prisma](../../../packages/db/prisma/schema.prisma) | Validación en [v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) | Adaptación / brecha declarada |
|---|---|---|---|
| Traza de invocación de herramienta | Se persiste en `AuditEventRecord` (`role: "agent"`, `action: "tool:<nombre>"` o nombre de herramienta, `summary` legible, `reason` en bloqueos, `evidenceJson` con metadatos de revisión y modelo). **Sin tabla nueva.** | `auditLogResponseSchema` valida `category` en `["carga","consulta","compromiso","evaluacion","propuesta","decision","plan","control"]`, `role` en `canonicalRoleSchema \| "agent"` y `action: string`. | No existen aún esquemas Zod dedicados en `v1.1.schemas.ts` para los argumentos/respuestas de cada tool: vivirán en `packages/agent/src/tools/schemas.ts` (Zod v4). Al escribir en `AuditEventRecord` se usarán únicamente categorías del enum vigente (`consulta`, `compromiso`, `evaluacion`, `propuesta`, `decision`, `plan`, `control`). |
| Aviso preventivo (`InternalNotice`) | Modelo `InternalNotice` ya existe en `schema.prisma` (`noticeId`, `workId`, `workItemId`, `materialId`, `kind`, `revision`, `recipientId`, `recipientRole`, `body`). | Sin esquema de intercambio dedicado en `v1.1.schemas.ts`. | Nota observada en código: [review-ptab.ts](../../../packages/db/src/s1/review-ptab.ts#L54) guarda `category: "aviso"` en `AuditEventRecord`, valor fuera del enum de `auditLogResponseSchema`. Al integrar `notificar_usuarios` y la vista S5 deberá mapearse o alinearse a `"control"`/`"consulta"` (o ampliarse el enum con acuerdo de consumidores). |
| Compromiso, evaluación, propuesta y decisiones | `DeliveryCommitmentRecord`, `AlternativeProposalRecord`, `DecisionEventRecord`, `Work`, `WorkAssignment`, `InventoryRecord`. Evaluación (`ReadinessEvaluation`) sigue sin modelo persistente propio. | `deliveryCommitmentSchema`, `readinessEvaluationSchema`, `alternativeProposalSchema`, `decisionRecordSchema`. | Sin cambios en `schema.prisma`. La pertenencia de `requirementId` a `workItemId` sigue documentada como pendiente en `coordinate-material-shortage`. |

### 5. Procedencia de datos y simulaciones declaradas
- Datos base de `P-TAB`: CSV sintéticos cargados por S0 (`OC-1043`, `OC-1038`, `GD-5521`, cuadrilla `TB`, frentes pisos 4, 5 y 6).
- Respuesta de Rosa en «Revisar ahora»: mientras el proveedor no tenga sesión (`demo-role-access`), el flujo puede recibir el texto libre del ensayo controlado o la respuesta del guion y pasarlo obligatoriamente por la herramienta `interpretar_respuesta_proveedor` (que invoca al modelo real y a `validarCompromiso`).
- Conformidad de Luis: aportada por el entorno controlado del dominio e inyectada por el servidor en `subcontractorConfirmation`, declarada explícitamente como simulación de actor.

### 6. Estructura propuesta de módulos en `packages/agent`
- `packages/agent/src/tools/contexto.ts`: tipos de `ContextoEjecucionAgente`, resultado uniforme de tool y helper de registro idempotente en `AuditEventRecord`.
- `packages/agent/src/tools/schemas.ts`: esquemas Zod v4 de entrada para las 6 herramientas.
- `packages/agent/src/tools/catalogo.ts`: definición de las 6 `betaZodTool` (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta`, `notificar_usuarios`).
- `packages/agent/src/tools/ejecutor.ts`: bucle acotado sobre `client.beta.messages.toolRunner({ max_iterations })`, prompt de sistema fijo y manejo controlado de errores (`ErrorModelo`, pausa, tope de iteraciones).
- `packages/agent/src/tools/*.test.ts`: pruebas unitarias e integración en SQLite temporal (positivas y de bloqueo, sin red).

## Risks / Trade-offs

- **[Latencia en demo en vivo (sin video)]** Pasar de 1 llamada LLM a 2–5 turnos con herramientas puede sumar segundos → **Mitigación:** usar `effort: "low"` en Claude, `max_iterations: 6`, respuestas de tools compactas en JSON, deduplicación inmediata si ya existe revisión procesada (0 llamadas extra al re-ejecutar), y respuesta `503` controlada ante timeout sin corromper estado.
- **[Prompt injection desde el mensaje libre de Rosa]** El texto del proveedor podría intentar instruir al agente a invocar `confirmar_propuesta` → **Mitigación:** `interpretar_respuesta_proveedor` ejecuta validación determinista (`validarCompromiso`) y reporta `ignoredInstructionsCount`; además, `confirmar_propuesta` tiene compuerta dura de servidor que rechaza cualquier invocación sin sesión/conformidad verificada, haciendo imposible un cambio unilateral de plan.
- **[No determinismo en el orden de llamadas del modelo]** El LLM podría intentar llamar a `evaluar_cuadrillas` antes de interpretar, o repetir `contactar_proveedores` → **Mitigación:** todas las tools son idempotentes y devuelven su estado real (`duplicada`, `sin_compromiso_vigente`, `bloqueada_autorizacion`), permitiendo al modelo corregir dentro del límite `max_iterations`.
- **[Desajuste menor en `category: "aviso"` de `review-ptab.ts`]** `auditLogResponseSchema` no incluye `"aviso"` → **Mitigación:** las trazas de `notificar_usuarios` usarán `"control"` (o se acordará ampliar el enum en `v1.1.schemas.ts` al conectar S5 en la fase de aplicación).
