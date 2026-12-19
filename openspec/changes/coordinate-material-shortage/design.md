# Design

## Context

Track 2, decisiones D1–D8 de la [definición funcional](../../../docs/DEFINICION-FUNCIONAL.md) y priorización inicial del [plan del MVP del caso cero](../../../docs/PLAN-MVP-CASO-CERO.md) (§10.1). El [modelo de dominio](../../../docs/diagrama-division-trabajo.mermaid) relaciona planificación, suministro y decisiones. Se usa una obra sintética con fecha simulada 2026-12-14 en Santiago. No mezclar el caso de puertas OB-24. Para los ejemplos compartidos del caso cero, las asignaciones `TB1`–`TB4` equivalen a `A1`, `A2`, `B1` y `B2` de §10, y los actores se identifican por rol canónico con su etiqueta de cargo/persona simulada (administrador/Ana, jefe de terreno/Carla, jefe de bodega/Marta, proveedor/Rosa, subcontratista/Luis).

## Goals / Non-Goals

Probar una respuesta inédita, recálculo por bloque y corrección humana con historial persistente. Personas y reloj simulados, CSV en lugar de ERP y chat propio sin envíos externos. Sin permisos de producción ni migración a Postgres.

## Decisions

### Contrato compartido v1.1 propuesto (S0–S7)

Acordar ejemplos con productores y consumidores antes de implementar. Se conservan las claves v1 de actividad, línea y evidencia. La necesidad diaria se desglosa en asignaciones, sin sumar otra vez el total diario. Fechas ISO, horas locales HH:mm en America/Santiago e instantes con zona. Cada ID pertenece a una obra. Un valor desconocido se distingue del cero observado.

| Intercambio | Campos y significado | Flujo |
|---|---|---|
| Evidencia | workId, revision, source, sourceRecordId, observedAt, receivedAt, reportedBy, verificationStatus, validUntil opcional | S0 → todos |
| Partida | stageId, workItemId, totalQuantity positiva, unit | S0 → S1, S7 |
| Plan | activityId, frontId, workItemId, requirementId, specialty, assignmentId, crewId, date, startTime, endTime, plannedQuantity, predecessors, released, skilled, available, restrictions | S0 → S1, S4, S7 |
| Requerimiento | requirementId, workItemId, materialId, unit de material, consumptionPerUnit, suppliedBy (constructora o subcontratista) | S0 → S1, S2, S6 |
| Compra propia | orderStatus (sin OC, emitida, aprobada), lineId, supplierId, executorId, deadlineOwnerId, ordered, received. Distribuir cada línea entre requerimientos sin exceder lo comprado. Sin OC no se inventa línea | S0 → S1, S2, S3 |
| Recepción e inventario | deliveryId, materialId, quantity, date, time opcional, lineId o noticeId. onHand descuenta retiros, reserved identifica reservas por assignmentId. El saldo abierto excluye lo recibido | S0 → S1, S4 |
| Compromiso | eventId, lineId, original, tramos de quantity, unit, date y time opcional, estado confirmado o por aclarar | S3 → S1 |
| Aviso | noticeId, workItemId, materialId, quantity, date, time, notifiedBy, status, original | S6 → S1 y bodega |
| Parte | reportId, date, reportedBy, status, líneas con assignmentId, executedQuantity, manHours | S7 → S1 |
| Evaluación | workItemId, revision, readiness, progress, deviation, shortages[] por assignmentId y cantidad, restrictions[] con tipo y responsable, evidencia | S1 → tablero y S4 |
| Propuesta | proposalId, revision, workItemId, asignaciones afectadas, alternatives con frontId, estado, razones y evidencia | S4 → terreno |
| Decisión y registro | eventId, workItemId, proposalId cuando aplique, revision, actorId, role, action, reason, occurredAt, evidencia y versión resultante del plan | Todos → S5 |
| Control de obra | agentPaused, anticipationDays, receiptNoticeDays, dailyReportDeadline | Administración → todos |

Cada recepción exige exactamente un origen de la misma obra y material. Para suministro propio se vincula a la línea de OC y para suministro del subcontratista al aviso. Ambos admiten ingresos parciales distintos. Validar exclusividad y correspondencia antes de persistir. No contar dos veces una guía por repetir la carga.

En `P-TAB`, `requirementId` y `specialty` (propuestos para acordar con Seba, Oscar y Mike en `1.2`) distinguen dentro de la misma partida las asignaciones de planchas de yeso-cartón (`OC-1043`, stock libre 0) de las actividades alternativas de estructura metálica con perfiles (`OC-1038` y guía `GD-5521`, stock libre 380), conservando `RN1`, `RN19` y `RN20`. Para ensayos y demostración en vivo, S0 expone un reinicio atómico a la versión 1 inicial (`2026-12-14 08:00`) restringido al rol administrador de obra; si falla, conserva intacto el estado vigente. Nota de brecha `B1` [R] (pendiente de confirmación entre Vichi y Nico en `1.1`): en la carga inicial del caso cero, el piso 4 figura liberado (`released: true`) en los datos que lee el agente, de modo que la restricción de eléctricos la aporta el jefe de terreno al corregir hacia el piso 6.

### Coordinación y persistencia

El modelo interpreta texto como dato. El motor verifica identidad, línea, cantidades, vigencia, permisos y disponibilidad. Ninguna instrucción en el mensaje autoriza acciones. Ante ambigüedad pedir aclaración. Identificar el modelo usado y cualquier simulación.

S3 consulta a Rosa por 120 planchas. [S1](../monitor-partida-readiness/design.md) devuelve el faltante por bloque. Los pisos 4 y 6 tienen material independiente y cuadrilla compatible. Carla bloquea el 4 y aprueba el 6. Solo Luis puede confirmar por su cuadrilla. Verificar pausa, revisión y viabilidad dentro de la operación que guarda plan, reservas, registro y aviso interno con Prisma sobre SQLite. Deduplicar por evento y propuesta. Una corrección invalida la propuesta sin crear versión de plan. Sin respuesta se mantiene pendiente.

**Primera entrega de S3 [R].** El modelo solo extrae cantidad, unidad, fecha y hora de cada tramo. Una validación propia y determinista decide: comprueba línea, unidad, saldo abierto de la línea (no un total fijo), fecha inequívoca respecto del reloj simulado y que cada cantidad, día y hora figure en el texto original. Basta un motivo para no aceptar ningún tramo. Las pruebas usan salidas grabadas del modelo, sin red. La salida sigue `DeliveryCommitment` del contrato v1.1 de S0: el motivo de aclaración va en `clarificationReason`, y `revision` con `evidence.receivedAt` ordenan las respuestas para «Repetición o desfase». Las instrucciones ignoradas y el detalle de los motivos van al registro de S5 sin ampliar el contrato. El modelo propuesto es `claude-sonnet-5-5`, configurable con `ANTHROPIC_MODEL`, con esfuerzo bajo, salida estructurada y respaldo automático ante negativas del modelo. Un fallo del modelo no es una respuesta ambigua del proveedor: no genera aclaración y el orquestador lo resuelve con la contingencia de plan 1.5. La consulta a Rosa es una decisión pura con clave por obra, línea y revisión; cuando la línea no tiene proveedor identificado o este no figura en el directorio, la aclaración interna va al responsable del plazo de la línea (`deadlineOwnerId`). El mensaje para la bandeja es provisorio hasta que 1.4 defina el formato común de eventos. S3 no agrega tablas: la consulta se guarda como evento `consulta` en `AuditEventRecord` con un id derivado de la clave, de modo que la clave primaria impide un segundo registro aunque dos procesos decidan a la vez, y el orquestador entrega el mensaje solo si el registro fue nuevo. Los compromisos se guardan en `DeliveryCommitmentRecord`, uno por mensaje del proveedor. El reinicio de obra de S0 borra ambos registros y permite volver a consultar. Para «Repetición o desfase», el vigente de una línea es el compromiso confirmado más reciente por `revision` y luego por el instante de `evidence.receivedAt`, y reemplaza al anterior sin sumar tramos. Es duplicado el mismo `eventId` o el mismo mensaje de origen (`source` y `sourceRecordId`) reentregado. Es desfasado lo anterior al último mensaje recibido de la línea, incluso si ese último quedó por aclarar, para no aplicar una confirmación superada por una duda posterior.

## Risks / Trade-offs

Las fechas sin hora siguen la hipótesis P2 de la sección 0. Los ejemplos sintéticos prueban aritmética, no impacto comercial. Acordar el adaptador del modelo y su contingencia antes del ensayo. Probar reinicio leyendo SQLite y conservar la versión anterior ante errores. La primera entrega de contratos/ejemplos (`1.2`) y carga/reinicio (`1.3`) prioriza `P-TAB` para destrabar el caso cero; ambas tareas quedan parciales y sin marcar hasta cubrir las cuatro partidas y los bloqueos restantes de P0.
