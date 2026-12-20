# Proposal

## Why

Una promesa parcial puede dejar una cuadrilla sin material a mitad de jornada. Según la [definición funcional](../../../docs/DEFINICION-FUNCIONAL.md) y las mentorías, anticipar el faltante permitiría acordar otra actividad. El ahorro sigue sin medir.

## What Changes

- S0 valida, versiona y permite reiniciar la obra sintética. S3 consulta por chat propio e interpreta respuestas nuevas.
- El agente opera sobre un bucle acotado con seis herramientas explícitas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta` con compuerta humana de servidor y `notificar_usuarios`), envolviendo el motor determinista y las validaciones de negocio.
- S4 propone frentes, procesa correcciones de terreno y exige dos conformidades. S5 conserva evidencia y traza de herramientas en SQLite con Prisma y permite pausar al agente.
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

Comparte el [contrato v1.1](design.md) con [vigilancia](../archive/2026-12-20-monitor-partida-readiness/proposal.md) y [avance](../record-daily-progress/proposal.md). Los requisitos de cobertura y avisos se especifican en vigilancia. Integrar los tres cambios antes de evaluar el flujo completo.
