# ParteDiario

Resumen del avance de una partida en la jornada: ejecutado, real frente a previsto, desviación y lo que queda.

**Base shadcn**: `Card` con `Progress` (la marca del previsto se agrega encima) y `Table`.

**Estado**: propuesta de diseño v1.

**Estados**
- **Con parte**: barra de avance real (`bg-texto`) con una marca del previsto (`lw-teal`), y las cifras en `lw-tabular`.
- **Cero informado**: muestra el cero que registró la persona.
- **Sin parte**: pasada la hora límite (18:00 en el caso cero), el avance del día es Desconocido (EstadoPartida). Nunca se muestra como cero.

**Qué aporta quien lo usa**: partida, unidad, total, ejecutado, programado hoy, real y previsto en porcentaje, y el estado del parte.

**Reglas**: solo el jefe de terreno registra el parte; los demás roles lo ven sin acciones.

**Fuente**: escenarios "Cierre de molduras", "Cero informado" y "Revisiones repetidas después del cierre" en `openspec/changes/record-daily-progress/specs/progress-tracking/spec.md`.
