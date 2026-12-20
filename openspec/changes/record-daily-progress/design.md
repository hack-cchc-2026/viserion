# Design

## Context

Se usa P-MOL de la [definición funcional](../../../docs/DEFINICION-FUNCIONAL.md), el [contrato v1.1](../coordinate-material-shortage/design.md) y la jornada de la obra sintética.

## Goals / Non-Goals

Separar avance observado, saldo pendiente y proyección. El parte no constituye una recepción ni un retiro de bodega.

## Decisions

Guardar con Prisma en SQLite un parte por obra y jornada, autor, estado y una línea por asignación con cantidad ejecutada y horas hombre. Validar rol, obra, jornada, referencias y valores no negativos. Deduplicar por parte y asignación. Identificar la partida mediante la actividad. Registrar evidencia por partida.

Avance = ejecutado acumulado / cantidad total. Desviación = ejecutado acumulado − programado acumulado al mismo cierre. Mostrar saldo de jornada y total pendiente por separado. Enviar la previsión revisada a S1 sin asignar el saldo a otro bloque automáticamente. Si se propone un cambio, sigue S4.

## Risks / Trade-offs

La hora local de las 18:00 es provisional (P4). Revisar al vencimiento y deduplicar el recordatorio por obra y jornada. Respetar la pausa S5. Sin parte, conservar el último dato válido con su fecha y distinguir el avance desconocido de la jornada.
