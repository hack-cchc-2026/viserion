# EstadoPartida

Etiqueta de estado de una partida o asignación que combina ícono, texto corto y, al lado, el bloque, responsable u hora.

**Base shadcn**: `Badge`, con dos variantes nuevas: `success` (rol `estado-ok`) y `warning` (rol `estado-alerta`). `destructive` para faltante, `secondary` para por verificar y `outline border-dashed` para desconocido.

**Estado**: propuesta de diseño v1.

**Estados** (`openspec/changes/monitor-partida-readiness/specs/work-readiness/spec.md`)

| Estado | Cuándo | Ícono | Color |
|---|---|---|---|
| Cubierta | Material físico libre suficiente | `CircleCheck` | `bg-estado-ok` |
| En riesgo | Depende de promesas a tiempo, o hay una restricción abierta | `TriangleAlert` | `bg-estado-alerta` |
| Faltante | Déficit comprobado en un bloque | `OctagonX` | `bg-estado-critico` |
| Por verificar | Saldos contradictorios: no certifica disponibilidad | `CircleHelp` | `bg-superficie` con borde |
| Desconocido | No hay dato (por ejemplo, parte diario faltante). Nunca se muestra como cero | `CircleDashed` | borde punteado |

**Regla**: el color nunca va solo. Siempre ícono y etiqueta, y al lado el bloque afectado, el responsable o la hora (`text-texto/75`, `lw-tabular` en horas y cifras).

**Qué aporta quien lo usa**: el estado y el texto de contexto.

**Forma**: la de shadcn Badge (`rounded-md`, `px-2 py-0.5`, texto 12px medium), con ícono de 14px.

**Modo oscuro (propuesta v2)**: los estados toman los tonos 400 de su familia y el texto pasa al rol `sobre-estado` (`lw-slate`). Todas las etiquetas quedan sobre 6,5:1.
