# Design

## Context

Usar el [contrato v1.1 de S0](../coordinate-material-shortage/design.md) y los CSV sintéticos de la [demo](../../../docs/DEFINICION-FUNCIONAL.md#10-flujo-principal-de-demostración). El botón de revisión simula el reloj diario. Recalcular ante nueva evidencia.

## Goals / Non-Goals

Identificar el primer bloque afectado y contactar al responsable sin comprar, mover cuadrillas ni convertir promesas en stock.

## Decisions

S1 toma partidas dentro de la ventana configurable (14 días de ejemplo). Por material, asignar el stock libre por hora de inicio y proyectar aparte los tramos pendientes. Una recepción sustituye la parte recibida de su compromiso. Comparar con cantidad programada × consumo por unidad. No duplicar el agregado diario. Para P-TAB el consumo de prueba es una plancha por unidad.

S2 compara cubicación con las cantidades de líneas de OC asignadas al requerimiento propio. S6 verifica avisos del subcontratista. Deduplicar avisos por tipo, obra, partida, material y revisión. Consultas al proveedor siguen la clave por línea de S3. En ambos casos usar el chat propio, guardar evidencia con S5 y comprobar la pausa antes de actuar.

## Risks / Trade-offs

P1–P3 de la sección 0 siguen por confirmar. Para ensayar se usan bloques 08:00–12:00 y 13:00–17:00, recepciones sin hora desde la siguiente jornada y aviso dos días antes del primer bloque. Un empate sin stock suficiente requiere decisión de terreno. El motor no elige una cuadrilla arbitrariamente.
