# EstadoPartida

Etiqueta de estado de una partida o asignación que combina ícono, texto corto y, al lado, el bloque, responsable u hora.

**Base shadcn**: `Badge`, con dos variantes nuevas: `success` (`lw-green`) y `warning` (`lw-amber`). `destructive` para faltante, `secondary` para por verificar y `outline border-dashed` para desconocido.

**Estado**: propuesta de diseño v1.

**Estados** (`openspec/changes/monitor-partida-readiness/specs/work-readiness/spec.md`)

| Estado | Cuándo | Ícono | Color |
|---|---|---|---|
| Cubierta | Material físico libre suficiente | `CircleCheck` | `bg-lw-green` |
| En riesgo | Depende de promesas a tiempo, o hay una restricción abierta | `TriangleAlert` | `bg-lw-amber` |
| Faltante | Déficit comprobado en un bloque | `OctagonX` | `bg-lw-red` |
| Por verificar | Saldos contradictorios: no certifica disponibilidad | `CircleHelp` | `bg-superficie` con borde |
| Desconocido | No hay dato (por ejemplo, parte diario faltante). Nunca se muestra como cero | `CircleDashed` | borde punteado |

**Regla**: el color nunca va solo. Siempre ícono y etiqueta, y al lado el bloque afectado, el responsable o la hora (`text-texto/75`, `lw-tabular` en horas y cifras).

**Qué aporta quien lo usa**: el estado y el texto de contexto.

**Forma**: la de shadcn Badge (`rounded-md`, `px-2 py-0.5`, texto 12px medium), con ícono de 14px.

**Decisiones a validar con diseño**
- El texto va en `lw-surface` fijo sobre el color lleno, porque `lw-amber` y `lw-green` como texto sobre `superficie` quedan en 4,5:1 o menos. Falta un token de texto sobre color: `TODO(tokens)`.
- En modo oscuro el borde de la etiqueta roja contra el fondo da 2,8:1. Se lee por el texto, pero conviene que diseño entregue colores de estado para oscuro.
