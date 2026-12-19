# Proposal

## Why

El [ejemplo de avance](../../../docs/ASIGNACIONES-DE-TRABAJO.md) distingue lo programado de lo ejecutado. Se probará si registrar el parte permite detectar desviaciones y ajustar la previsión sin cambiar el plan.

## What Changes

- S7 permite al jefe de terreno registrar cantidades y horas por asignación. Actualiza avance, desviación y saldo.
- Recordar el parte pendiente y mantener visible la incertidumbre. Excluir reprogramación autónoma y ajustes automáticos del inventario físico.

## Capabilities

### New Capabilities

- `progress-tracking` registra el parte diario y comunica el avance a S1.

### Modified Capabilities

Ninguna publicada en `openspec/specs/`.

## Impact

Usa las asignaciones de S0, el tablero de S1 y el registro y la pausa de S5.
