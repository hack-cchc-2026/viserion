# Proposal

## Why

La corrida preventiva global ya está programada para las 07:00 de Santiago. Un control en administración permite observar sus efectos en la demo o iniciar una revisión fuera de ese horario. Hoy «Revisar ahora» procesa la obra de la sesión.

## What Changes

- Añadir el botón «Analizar todas las obras» en `/admin`, que inicia inmediatamente el mismo lote que procesa el disparador diario y muestra un resumen con obras completadas, pausadas y fallidas.
- Proteger el disparador con una sesión activa de administración y un permiso explícito de operación global. La configuración de cuentas habilitadas es una hipótesis de diseño para revisar antes de implementar.
- Conservar la corrida de las 07:00, la revisión por obra, la pausa, la deduplicación y las decisiones humanas. El alcance comprende un botón y una ruta de servidor, con los datos y la persistencia existentes.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `daily-preventive-analysis`: añade el disparador global bajo demanda y sus resultados visibles en administración.

## Impact

- Panel `/admin`, autenticación, contratos y cliente API de `packages/app-web`. Ambos disparadores usan el lote de `packages/agent`.
- La [corrida archivada](../archive/2026-12-20-schedule-daily-preventive-analysis/tasks.md) aporta evidencia local de resultados parciales, pausa y deduplicación. Esta propuesta agrega un escenario de demostración funcional pendiente de verificar con datos sintéticos.
