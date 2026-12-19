# Proposal

## Why

El [ejemplo de porcelanato](../../../docs/ASIGNACIONES-DE-TRABAJO.md) muestra cómo un saldo diario puede ocultar una mañana sin material. Se probará si distinguir al suministrador evita alertas erróneas (D2, D3 y D8).

## What Changes

- S1 calcula y muestra cobertura por bloque y avance por partida.
- S2 avisa a compras cuando falta OC propia. S6 pide el aviso del subcontratista y lo comunica a bodega.
- Quedan fuera emitir OC, controlar compras del subcontratista y conciliar guías automáticamente.

## Capabilities

### New Capabilities

- `work-readiness` calcula la cobertura y clasifica las partidas.
- `supply-confirmation` dirige avisos preventivos por chat interno.

### Modified Capabilities

Ninguna publicada en `openspec/specs/`.

## Impact

Complementa los requisitos de [coordinación](../coordinate-material-shortage/proposal.md) con nombres distintos. Consume su pausa S5 y el avance de S7.
