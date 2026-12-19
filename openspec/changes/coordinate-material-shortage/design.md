# Design

## Context

La propuesta de Reagenda §4 y §13.6 y el chat de investigación comparten el caso de planchas. Se elige para la primera prueba porque permite comprobar cantidades, corrección y doble conformidad. El caso de puertas OB-24 tiene otros datos y una propuesta fija. No mezclar sus existencias ni sus fechas.

## Goals / Non-Goals

Demostrar una respuesta escrita en vivo y una decisión verificable en una sesión. Sin persistencia obligatoria, envío externo, permisos de producción ni planificación completa. Los roles de demo son simulados.

## Decisions

### Contrato mínimo propuesto v1

| Intercambio | Campos y semántica | Entrega y consumo |
|---|---|---|
| Evidencia común | workId, revision, source, sourceRecordId, observedAt, receivedAt, reportedBy, verificationStatus, validUntil opcional. Instantes con zona, fechas de obra ISO en Santiago. | Nico → todos |
| Plan e inventario | activityId, frontId, crewId, needDate, materialId, unit, required, onHand, reserved, predecessors, released, skilled, available, restrictions. Desconocido explícito. | Nico → Mike |
| Abastecimiento | lineId, supplierId, executorId, deadlineOwnerId, ordered, received, deliveryId. El saldo abierto excluye lo recibido. | Nico → Oscar y Mike |
| Mensaje interpretado | eventId, lineId, original, tramos de quantity, unit y date, estado confirmado o por aclarar, evidencia común. | Oscar → Mike |
| Evaluación | proposalId, revision, activityId, shortage, alternatives con frontId, estado, razones y referencias a evidencia. | Mike → Seba |
| Decisión | eventId, proposalId, revision, actorId, role, action, reason, occurredAt. Resultado con estado y versión de plan. | Seba → Mike y Vichi |

Una línea por material en el ejemplo. Unidades enteras y fechas distintas para A y B. Propuesta de prueba en diciembre de 2026. El lunes 14 se consulta por 120. La entrega parcial del miércoles 16 cubre el jueves 17 y deja un déficit el viernes 18. El resto llega el lunes 21. Los pisos 4 y 6 tienen material independiente y cuadrilla compatible. Al bloquear el 4 queda el 6.

### Límites y coordinación

El agente pregunta e interpreta texto como dato. El motor valida identidades, vigencia, cantidades y autorizaciones. Una interpretación incierta vuelve a revisión. Ningún mensaje ejecuta acciones administrativas. La demostración debe identificar si usa un modelo o un sustituto. El adaptador definitivo requiere acuerdo sobre modelos, licencia, privacidad y conectividad.

Una corrección crea otra revisión. La aprobación pasa a espera de conformidad. Al confirmar, comparar versión y aplicar plan, reserva y registro juntos, deduplicando por evento y propuesta. Una negativa conserva la base. Sin respuesta se mantiene pendiente. Notificar solo dentro de la sesión.

## Risks / Trade-offs

Una sola sesión permite probar el flujo sin decidir base de datos, pero pierde historia al cerrar. Un conjunto sintético prueba aritmética, no demanda comercial. Validar con terreno quién libera frentes y qué evidencia admite. Antes de crecer, decidir si se necesita carga multiformato, persistencia o canal real. Para revertir la demostración, reiniciar desde la base sintética.
