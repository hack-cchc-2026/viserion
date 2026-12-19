# EventoHistorial

Lista cronológica de lo que pasó en una partida: quién, cuándo, qué, con qué evidencia y en qué versión del plan.

**Base shadcn**: lista propia con `Badge` (versión) y `Separator`.

**Estado**: propuesta de diseño v1.

**Qué aporta quien lo usa**: por evento, el actor (persona o Leadway), el instante (`lw-tabular`), el tipo (respuesta, cálculo, propuesta, corrección, aprobación, conformidad, plan), el motivo o la evidencia y la versión.

**Reglas**
- Distingue la respuesta original, el cálculo, las propuestas, las dos autorizaciones y el plan resultante.
- Las propuestas reemplazadas siguen en la lista.
- Solo `admin` ve el historial completo.

**Fuente**: requisito "Historial verificable" y escenario "Reconstrucción" en `openspec/changes/coordinate-material-shortage/specs/decision-center/spec.md`.
