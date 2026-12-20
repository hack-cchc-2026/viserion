# Proposal

## Why

Las partidas pueden requerir varios materiales, pero en la vista de terreno no se distingue con precisión qué perfil, fijación, pintura o cerámica está asociado a cada stock y faltante. Esa falta de detalle dificulta verificar preventivamente una partida y relacionar el problema con su orden de compra, proveedor o responsable de suministro.

## What Changes

- Agregar una descripción técnica legible a cada requerimiento de material vinculado a una partida, conservando la relación existente de varios requerimientos por partida.
- Entregar y validar ese detalle junto con el requerimiento en el contrato compartido, y persistirlo con los datos de la obra.
- Completar datos sintéticos con materiales constructivos diferenciados, incluidos ejemplos de perfiles, tornillos, pintura, cerámicos y fragüe.
- Mostrar cada material y su detalle con su estado preventivo, cantidades y faltantes en la vista de estado de partidas del dashboard de la persona autenticada.
- Asociar visualmente el proveedor y el estado de compra cuando exista una OC; identificar por separado el suministro del subcontratista, su aviso y la restricción pendiente cuando corresponda.
- Mantener los cálculos, fuentes de stock y reglas de cobertura existentes; el detalle no implica sustitución ni cambia decisiones de abastecimiento.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `work-readiness`: cada partida expone sus materiales con descripción técnica y estado preventivo, incluyendo evidencia de stock, faltante, OC/proveedor o aviso de suministro aplicable.

## Impact

- Persistencia Prisma/SQLite: `MaterialRequirement` y su carga de datos de demostración.
- Contrato compartido `packages/db/src/contracts/v1.1.ts` y validación de intercambio `packages/app-web/src/lib/contracts/v1.1.schemas.ts`; adaptar productores y consumidores que construyen snapshots y vistas.
- Evaluación preventiva y adaptación del tablero de partidas en `packages/agent` y `packages/app-web`, incluida la tarjeta de estado de partidas del dashboard.
- Proveedores de compra relacionados desde `PurchaseOrderLine.supplierId`; el contrato deberá exponer el nombre de proveedor de forma validada o la adaptación de lectura deberá resolverlo explícitamente.
- Sin dependencias nuevas ni cambios a la autonomía del agente. Los datos del caso cero son sintéticos.
