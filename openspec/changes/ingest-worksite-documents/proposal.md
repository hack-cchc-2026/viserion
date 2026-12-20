# Proposal

## Why

El [caso cero](../../../docs/DEFINICION-FUNCIONAL.md#101-caso-cero-el-caso-del-pitch) parte de datos sintéticos de obra preparados por el equipo. En S10 [R], la hipótesis es que sugerir vínculos y datos con evidencia de las EETT y la cubicación reduce la transcripción manual sin introducir saldos o requerimientos sin verificar.

## What Changes

- Proponer una etapa documental P2 para clasificar EETT y cubicaciones ya cargadas, extraer material, unidad y cantidad cuando consten en la fuente, y sugerir vínculos a partidas, frentes y materiales de la obra.
- Mostrar cada sugerencia junto con la versión del archivo y su evidencia. Oficina técnica revisa, corrige o rechaza. El administrador confirma la revisión de entradas mediante S0.
- Mantener el MVP de cuatro horas con datos sintéticos estructurados. La extracción de programa, nómina, OC y guías, la conciliación de recepciones y la comparación de revisiones de diseño quedan para sus propios alcances.

## Capabilities

### New Capabilities

- `worksite-documents`: convierte documentos de obra en sugerencias trazables de datos y vínculos, pendientes de revisión humana.

### Modified Capabilities

Ninguna.

## Impact

El insumo es un archivo con identidad y versión de la misma obra en S0. La salida es un borrador para el flujo de validación de [coordinación](../coordinate-material-shortage/design.md). [Vigilancia](../archive/2026-12-20-monitor-partida-readiness/design.md) sigue consumiendo la revisión estructurada confirmada. La prueba de RAG queda fuera del camino crítico y la elección de proveedor queda pendiente de medir el valor sobre el corpus sintético.
