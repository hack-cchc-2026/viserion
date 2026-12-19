# TarjetaCuenta

Tarjeta "La cuenta": muestra por asignación cuánto se necesita, cuánto llega a tiempo y cuánto falta, con el mensaje original que la originó.

**Base shadcn**: `Card` (`CardHeader`, `CardTitle`, `CardContent`) con `Table` y `Badge`.

**Estado**: propuesta de diseño v1.

**Cuándo usarlo**: dentro de una alerta de faltante y al abrir una FilaPartida. Explica el cálculo para que la persona lo revise; el cálculo lo hace el motor, no la IA.

**Qué aporta quien lo usa**: filas por asignación (bloque, frente, requerido, cubierto, faltante), el total faltante, el stock físico y la nota con el mensaje original y quién lo envió.

**Reglas**
- Cifras alineadas a la derecha con `lw-tabular`.
- El faltante va con EstadoPartida, no solo con el número en rojo.
- La nota con el mensaje original va siempre, con ícono `MessageSquare` y el nombre de quien lo escribió.

**Forma**: la de shadcn Card (`bg-card` = superficie, `border`, `rounded-xl`); título en mayúsculas 12px `text-muted-foreground`.

**Fuente**: escenario "Entrega parcial de P-TAB en el caso cero" (`openspec/changes/monitor-partida-readiness/specs/work-readiness/spec.md`); tarjeta "La cuenta" de `prototypes/reagenda-chat.html`.
