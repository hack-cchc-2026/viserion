# Proposal

## Why

Una promesa parcial puede dejar una cuadrilla sin material a mitad de jornada. Según la [definición funcional](../../../docs/DEFINICION-FUNCIONAL.md) y las mentorías, anticipar el faltante permitiría acordar otra actividad. El ahorro sigue sin medir.

## What Changes

- S0 valida, versiona y permite reiniciar la obra sintética. S3 consulta por chat propio e interpreta respuestas nuevas.
- S4 propone frentes y exige dos conformidades. S5 conserva evidencia en SQLite con Prisma y permite pausar al agente.
- Se excluyen envíos externos, compras, sustituciones, ERP real, OCR, BIM y optimización global.

## Capabilities

### New Capabilities

- `worksite-inputs` valida obra, partidas, bloques y suministro.
- `supply-confirmation` interpreta compromisos de la constructora.
- `work-readiness` evalúa frentes alternativos.
- `decision-center` controla autorización, versiones, registro y pausa.

### Modified Capabilities

Ninguna publicada en `openspec/specs/`.

## Impact

Comparte el [contrato v1.1](design.md) con [vigilancia](../monitor-partida-readiness/proposal.md) y [avance](../record-daily-progress/proposal.md). Los requisitos de cobertura y avisos se especifican en vigilancia. Integrar los tres cambios antes de evaluar el flujo completo.
