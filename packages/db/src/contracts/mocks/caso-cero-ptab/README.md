# Mocks y contratos v1.1 · Caso cero (`P-TAB`)

Entregable del **Plan 1.2** para `P-TAB` (`coordinate-material-shortage`, tarea `1.2`, fase 1).

## Archivos incluidos

| Archivo | Intercambio | Productor → Consumidores |
|---|---|---|
| `01-obra-cargada.json` | Obra versión 1 (`P-TAB`, `TB1`–`TB4`, `OC-1043`, `OC-1038`, `GD-5521`, stock y frentes) | S0 → S1, S3, S4, S5 |
| `02-faltante-por-bloque.json` | Evaluación de cobertura por bloque (`TB1`/`TB2` cubiertos, `TB3` 5/30, `TB4` 0/25, faltan 50) | S1 → UI y S4 |
| `03-respuesta-interpretada.json` | Compromiso interpretado del proveedor (70 el 16/12 y 50 el 21/12 sin hora; stock sigue en 0) | S3 → S1 |
| `04-propuesta.json` | Propuesta de frente alternativo tras corregir piso 4 → piso 6 (200 de 380 perfiles libres) | S4 → UI terreno |
| `05-decision.json` | Secuencia de decisiones: corrección (v1), aprobación terreno (v1) y conformidad subcontratista (v2) | S4 → S5 |
| `06-evento-registro.json` | Registro cronológico de auditoría de `P-TAB` hasta pausa del administrador | Todos → S5 / UI |

## Cómo importarlos

```ts
// Tipos compartidos y mocks tipados (desde cualquier paquete del monorepo)
import { casoCeroMocks, type WorksiteSnapshot } from "@reagenda/db/contracts";

// Esquemas Zod v4 (dentro de @reagenda/web)
import {
  worksiteSnapshotSchema,
  readinessEvaluationSchema,
  deliveryCommitmentSchema,
  alternativeProposalSchema,
  decisionSequenceSchema,
  auditLogResponseSchema,
} from "@/lib/contracts/v1.1.schemas";
```

## Notas de integración

- `TB1`–`TB4` corresponden a `A1`, `A2`, `B1`, `B2` de `docs/DEFINICION-FUNCIONAL.md §10` (incluido como `aliasId`).
- `requirementId` y `specialty` en `plan` y `requirements` separan las asignaciones de planchas (`REQ-PTAB-PLANCHAS`) de la estructura alternativa con perfiles (`REQ-PTAB-PERFILES`).
- `F-P4` parte con `released: true` en `01-obra-cargada.json` (brecha `B1`) para que el agente lo proponga primero y terreno lo bloquee en la corrección.
- Tareas OpenSpec `1.2` y `1.3` cubiertas: las cuatro partidas (`P-TAB`, `P-CER`, `P-PIN`, `P-MOL`), los dos orígenes de recepción (`lineId` de OC propia y `noticeId` de aviso confirmado de subcontratista), el rechazo ante origen inválido o unidad incompatible y la distinción entre stock desconocido (`null`) y cero observado (`0`) quedan validados por `worksite-service.ts` y `worksite-service.test.mjs`.

## Ampliación provisional de la carga CSV

Los CSV de `csv/` cargan además tres partidas sintéticas para probar la integración del tablero. P-MOL incluye una asignación histórica de 100 m el viernes 11 de diciembre de 2026 para ensayar el acumulado del parte diario junto a los 40 m previstos el lunes 14. Los seis JSON de arriba conservan el recorrido original de P-TAB. Estos valores adicionales son provisionales; no corresponden a datos de una obra real.

| Partida | Valores cargados | Pendiente |
|---|---|---|
| P-CER | 60 m² de cerámica en baños del piso 2, un bloque el 22/12 a las 08:00, stock 0 y sin OC | Aviso a Paula y aceptación de S0 |
| P-PIN | 80 m² de muros en piso 3, 80 litros de pintura, un bloque el 16/12 a las 08:00, stock 0 y suministro de Diego sin OC propia | Aviso de recepción a bodega y aceptación de S0 |
| P-MOL | 200 m totales, 40 m programados el 14/12 a las 08:00; guía de 200 m, 100 m retirados y 100 m libres | Persistir los 100 m ejecutados mediante S7; no se infieren del inventario |

La carga de S0 tiene siete actores de obra (Diego se suma al directorio), cuatro partidas y siete asignaciones programadas. El acceso de demo crea siete cuentas: seis actores habilitados para web, incluidos dos subcontratistas, y Rosa sin acceso web. `01-obra-cargada.json` sigue limitado a P-TAB como ejemplo del contrato inicial.

El seed de S0 lee todos los archivos de `csv/`. En una base nueva carga las cuatro partidas. Si encuentra una carga inicial P-TAB sin actividad operativa posterior, completa las partidas del CSV conservando las cuentas y sesiones; si ya hay avisos, compromisos, propuestas, decisiones o acciones posteriores, no reinicia la obra y requiere `--force` explícito.
