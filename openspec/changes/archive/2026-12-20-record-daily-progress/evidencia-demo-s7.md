# Evidencia de demo y contraste S7 (`record-daily-progress`, tarea 1.4)

- **Fecha:** 2026-12-20
- **Ejecución:** Nico (reasignada desde Vichi según acuerdo del equipo para retirar bloqueos en fases técnicas)
- **Pruebas automatizadas ejecutadas:**
  - `pnpm --filter @reagenda/db test` → [progress.test.mjs](../../../packages/db/src/s7/progress.test.mjs) (`3/3` pruebas S7, `25/25` totales en `@reagenda/db`)
  - `pnpm --filter @reagenda/web test` → [progress.schemas.test.ts](../../../packages/app-web/src/lib/contracts/progress.schemas.test.ts) (`2/2` pruebas de contrato API `POST /api/progress`)
- **Datos usados:** 100 % sintéticos (`P-MOL`, 200 m totales, 100 m históricos del viernes 11/12, 40 m previstos del lunes 14/12, hora límite `18:00`).

## Contraste esperado vs. observado

| Escenario (`progress-tracking/spec.md`) | Esperado | Observado (SQLite + S1 + Zod) |
|---|---|---|
| Cierre de molduras (`P-MOL`, `HU-11`) | `100 m` previos + `30/40 m` hoy → `130 m`, `65 %` real vs `70 %` previsto, desviación `−10 m`, saldo hoy `10 m`, saldo total `70 m`; plan y stock intactos | **OK:** `progress=65`, `deviation=-10`, `executed=130`, `todayRemaining=10`, `totalRemaining=70`, `evaluarObra` recibe `progress=65, deviation=-10`; `plan` e `inventory` idénticos |
| Reenvío del mismo parte | Suma una sola vez (idempotente) y registra autor `ACT-TERRENO` | **OK:** 2 informes (`11/12` y `14/12`), 2 líneas, 2 eventos `registrar_parte_diario`, sin duplicar cantidades |
| Parte inválido | `403` por rol ajeno; `422` por jornada/obra ajena o valores negativos; conserva avance previo | **OK:** `ACT-COMPRAS` → `403`; jornada `2026-12-11` con `MOL1` → `422`; `-1` → `422`; `dailyExecutedQuantity` conservado |
| Parte ausente tras cierre (`18:00`, `HU-12`) | 1 solo recordatorio deduplicado por obra y jornada para Carla (`ACT-TERRENO`); avance del día queda como desconocido (`null`), nunca `0`; bloqueado en pausa (`RN18`) | **OK:** antes de `18:00` → `antes_del_plazo` (`0` avisos); en pausa tras `18:00` → `en_pausa` (`0` avisos); dos revisiones `18:05` y `18:30` → `recordatorio_registrado` / `ya_registrado`, `1` `InternalNotice` (`AV-PARTE-OBRA-CASO-CERO-2026-12-14`) para `ACT-TERRENO`, `progress=null`, `dailyExecutedQuantity=null`, `reportedForDate=false` |
| Cero explícito informado (`0` ejecutado) | Muestra `0` observado (`reportedForDate=true`) y **no** envía recordatorio por ausencia de parte | **OK:** `dailyExecutedQuantity=0`, `progress=0`, `dailyRemainingQuantity=40`, `reportedForDate=true`, `reviewDailyProgressDeadline` → `parte_registrado` (`0` avisos) |

## Revisión frente a rúbricas Hack CChC 2026 (`revisar-hack-cchc`)
- **Demostración funcional verificable (30 %):** los cinco escenarios de `progress-tracking` están cubiertos por pruebas reproducibles sobre SQLite real, API validada con Zod (`POST /api/progress`) e integración en `POST /api/reviews` y `evaluarObra`.
- **Calidad de decisiones técnicas (25 %):** separación estricta entre ausencia de parte (`null` + recordatorio deduplicado) y cero informado (`0`), sin mutar plan ni inventario físico y respetando la pausa `RN18`.
