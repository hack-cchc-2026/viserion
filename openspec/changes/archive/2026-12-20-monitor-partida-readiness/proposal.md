# Proposal

## Why

El [caso cero](../../../../docs/DEFINICION-FUNCIONAL.md#101-caso-cero-el-caso-del-pitch) muestra cómo una OC de 120 planchas puede cubrir la cantidad total y dejar dos bloques del viernes con faltante. El [plan de cuatro horas](../../../../docs/PLAN-MVP-CASO-CERO.md) propone verificar primero el cálculo de P-TAB con datos sintéticos y el aviso preventivo a terreno. El [ejemplo de porcelanato](../../../../docs/ASIGNACIONES-DE-TRABAJO.md) y los escenarios de distintos suministradores siguen siendo parte del P0 completo (D2, D3 y D8).

## What Changes

- S1 calcula y muestra cobertura por bloque y avance por partida.
- En las primeras cuatro horas [R], S1 calcula P-TAB y genera el aviso por OC-1043 para el jefe de terreno al revisar. El tablero y las demás partidas se completan después.
- S2 avisa a compras cuando falta OC propia. S6 pide el aviso del subcontratista y lo comunica a bodega.
- Quedan fuera emitir OC, controlar compras del subcontratista y conciliar guías automáticamente. El análisis de documentos se propone en [S10](../../ingest-worksite-documents/proposal.md), para después del MVP.

## Capabilities

### New Capabilities

- `work-readiness` calcula la cobertura y clasifica las partidas.
- `supply-confirmation` dirige avisos preventivos por chat interno.

### Modified Capabilities

- `demo-role-access` amplía el acceso al chat para los responsables de compra, bodega y suministro de la obra sintética.

## Impact

Consume entradas validadas por S0 y compromisos validados por S3. Entrega faltantes por asignación a S4 de [coordinación](../../coordinate-material-shortage/proposal.md), que gestiona la alternativa y la doble conformidad. Usa la pausa y el registro de S5 y el avance de S7 para el tablero.
