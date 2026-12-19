# FilaPartida

Fila del tablero de partidas: código y nombre, estado, motivo con su evidencia y responsable.

**Base shadcn**: `Table` (`TableHeader`, `TableRow`, `TableCell`) con `Badge` en la columna de estado.

**Estado**: propuesta de diseño v1.

**Cuándo usarlo**: en la vista de partidas dentro de la ventana de anticipación (14 días en el caso cero). Una fila por partida; al abrirla se ve TarjetaCuenta.

**Qué aporta quien lo usa**: código (`P-TAB`), nombre, estado (EstadoPartida), motivo en una línea, responsable y, si hay, el bloque y la hora del primer déficit.

**Reglas**
- Ordenar por gravedad y luego por fecha de inicio: faltante, en riesgo, por verificar, cubierta.
- Cifras y horas en `lw-tabular`.
- Si la compra es del subcontratista, el motivo es el aviso a bodega pendiente, nunca la falta de OC propia.

**Fuente**: requisito "Estado y evidencia por partida" y "Restricciones según el suministrador" en `openspec/changes/monitor-partida-readiness/specs/work-readiness/spec.md`; partidas P-TAB, P-CER y P-PIN de `docs/DEFINICION-FUNCIONAL.md`.
