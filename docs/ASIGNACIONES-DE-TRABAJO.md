# Reagenda · Asignaciones de trabajo por bloque horario

**Decidido por el equipo el 19 de diciembre de 2026.** La unidad mínima de planificación y de cálculo es la **asignación de trabajo por bloque horario**. El jefe de terreno carga el **parte diario**. El ejemplo usa datos sintéticos e ilustra cómo relacionar el suministro con los [consumos fechados](../openspec/changes/coordinate-material-shortage/proposal.md). Este documento no modifica por sí solo el contrato de OpenSpec: los campos nuevos están propuestos en la [definición funcional](DEFINICION-FUNCIONAL.md#14-propuesta-de-capacidades-y-cambios-para-openspec).

Este documento, el [diagrama de división del trabajo](diagrama-division-trabajo.mermaid) y la definición funcional usan los mismos nombres. Si cambia uno, cambian los tres.

La **asignación de trabajo** indica qué cantidad debe ejecutar una cuadrilla, en qué frente y durante qué bloque horario. Una jornada se divide en bloques (por ejemplo, mañana y tarde). Si varias cuadrillas trabajan en paralelo, cada una tiene su propia asignación dentro de la misma actividad.

## Conceptos de obra

| Concepto | Definición |
|---|---|
| Etapa | Grupo de partidas de una misma fase, por ejemplo obra gruesa o terminaciones. |
| Partida | Trabajo constructivo que se debe ejecutar. Es lo que se sigue durante la obra para conocer su avance. |
| Frente de trabajo | Lugar físico donde se ejecuta la partida. |
| Cuadrilla | Equipo de trabajadores que ejecuta el trabajo. |
| Actividad | Unidad de trabajo programada dentro de una partida. |
| Jornada | Periodo de trabajo disponible durante el día. |
| Bloque horario | Tramo de una jornada con hora de inicio y de término, por ejemplo 08:00–12:00. |
| Asignación de trabajo | Cantidad que una cuadrilla debe ejecutar en un frente durante un bloque horario. Reemplaza a la «tarea diaria». |
| Requerimiento | Material que necesita una partida, cuánto consume por unidad de trabajo y quién lo suministra (constructora o subcontratista). |
| Rendimiento | Cantidad de trabajo ejecutada por unidad de tiempo. |
| Horas hombre (HH) | Suma de las horas trabajadas por cada integrante de la cuadrilla. |
| Avance físico | Cantidad efectivamente ejecutada respecto del total de la partida. |
| Parte diario | Registro de lo ejecutado durante la jornada, con la cuadrilla, el sector, el avance y las horas trabajadas. Lo carga el jefe de terreno al cierre de cada jornada. |
| Registro de avance | Una línea del parte diario: lo ejecutado en una asignación. |

Referencia sobre el registro en obra · [Red de datos](https://www.iwpsys.cl/).

## Ejemplo de instalación de porcelanato

En el piso 3 de la torre A se deben instalar **500 m²** de porcelanato. Trabajan dos cuadrillas de tres personas cada una, con jornadas de ocho horas. Si cada cuadrilla instala 50 m² diarios, entre ambas cubren 100 m² al día y completan la partida en cinco jornadas.

| Jornada | Cuadrilla A | Cuadrilla B | Avance diario previsto | Acumulado previsto |
|---|---:|---:|---:|---:|
| Lunes | 50 m² | 50 m² | 100 m² | 20 % |
| Martes | 50 m² | 50 m² | 100 m² | 40 % |
| Miércoles | 50 m² | 50 m² | 100 m² | 60 % |
| Jueves | 50 m² | 50 m² | 100 m² | 80 % |
| Viernes | 50 m² | 50 m² | 100 m² | 100 % |

Vista por jornada, la partida tiene diez filas, una por cuadrilla y día. Cada fila se divide en bloques, como muestra la tabla siguiente. Al cierre de cada jornada, el parte diario permite comparar la cantidad ejecutada con la programada y actualizar el avance físico.

### Bloques de trabajo del lunes

Con rendimiento uniforme, el lunes tiene cuatro asignaciones de trabajo, una por cuadrilla y bloque. El consumo se calcula siempre sobre los bloques, nunca sobre la fila diaria, para no contarlo dos veces.

| Jornada | Horario | Cuadrilla | Trabajo programado |
|---|---|---|---:|
| Lunes | 08:00–12:00 | A | 25 m² |
| Lunes | 13:00–17:00 | A | 25 m² |
| Lunes | 08:00–12:00 | B | 25 m² |
| Lunes | 13:00–17:00 | B | 25 m² |

### Esfuerzo previsto

- Cada cuadrilla aporta 3 trabajadores × 8 horas = 24 HH por jornada.
- Las dos cuadrillas aportan 2 × 24 HH = 48 HH diarias.
- La partida requiere 5 jornadas × 48 HH = **240 HH**.

## Modelo conceptual

```text
Obra
└── Etapa
    └── Partida                      avance físico = ejecutado / cantidad total
        ├── Requerimiento            material, consumo por unidad, quién suministra
        └── Actividad por frente
            ├── Asignación 01
            │   ├── Cuadrilla
            │   ├── Jornada y bloque horario
            │   ├── Cantidad programada
            │   ├── Materiales requeridos = cantidad programada × consumo por unidad
            │   └── Registro de avance   cantidad ejecutada y horas hombre (parte diario)
            ├── Asignación 02
            └── Asignación 03
```

Los nombres de la primera columna son los del [diagrama](diagrama-division-trabajo.mermaid).

| Entidad en el diagrama | Concepto | Nombre técnico sugerido |
|---|---|---|
| `OBRA` | Obra | `Work` (`workId` en el contrato v1) |
| `ETAPA` | Etapa | `Stage` |
| `PARTIDA` | Partida | `WorkItem` |
| `FRENTE` | Frente de trabajo | `WorkFront` |
| `ACTIVIDAD` | Actividad | `Activity` |
| `CUADRILLA` | Cuadrilla | `Crew` |
| `JORNADA` | Jornada | `WorkShift` |
| `ASIGNACION_TRABAJO` | Asignación de trabajo por bloque | `WorkAssignment` |
| `PARTE_DIARIO` | Parte diario | `DailyReport` |
| `REGISTRO_AVANCE` | Registro de avance | `ProgressRecord` |
| `MATERIAL` | Material | `Material` |
| `REQUERIMIENTO` | Requerimiento de material | `MaterialRequirement` |
| `ORDEN_COMPRA`, `LINEA_OC` | Orden de compra de la constructora y su línea | `PurchaseOrder`, `PurchaseOrderLine` |
| `ASIGNACION_OC` | Parte de una línea de OC destinada a un requerimiento | `OrderAllocation` |
| `COMPROMISO` | Entrega prometida por el proveedor, con cantidad, fecha y hora | `DeliveryCommitment` |
| `AVISO_RECEPCION` | Aviso del subcontratista al jefe de bodega sobre una entrega de su propia compra | `ReceiptNotice` |
| `RECEPCION` | Ingreso a bodega según la guía de despacho | `Receipt` |
| `STOCK`, `RESERVA` | Existencia en bodega y cantidad apartada para una asignación | `StockItem`, `Reservation` |
| `RESTRICCION`, `PROPUESTA`, `DECISION` | Lo que impide ejecutar, la alternativa y sus conformidades | `Restriction`, `Proposal`, `Decision` |

No confundir `ASIGNACION_TRABAJO` (cuadrilla y bloque) con `ASIGNACION_OC` (material de una orden).

En P0 cada recepción de bodega se imputa a un único origen según quién suministra. Para la constructora se usa una línea de OC y para el subcontratista un aviso de recepción. Un origen puede tener varias recepciones parciales. El aviso por sí solo no acredita ingreso de material.

## Reglas de cálculo por bloque

1. Antes de cada bloque se compara el material que necesitan sus asignaciones con el stock libre a la hora de inicio.
2. Una recepción cuenta desde su fecha y hora. Si solo se conoce el día, cuenta desde la jornada siguiente. Es una propuesta conservadora que el equipo debe confirmar.
3. Una entrega prometida es una proyección: no aumenta el stock hasta que bodega la recibe.
4. El material se reparte por orden de inicio de bloque. Si dos asignaciones empiezan a la misma hora y no alcanza para ambas, se informa el faltante de cada una y decide el jefe de terreno.
5. El resultado nombra la cuadrilla, el frente, el bloque y la cantidad que falta.

## Parte diario y avance

Al cierre de cada jornada, el jefe de terreno carga el parte diario: una línea por asignación con la cantidad ejecutada y las horas hombre.

- **Avance físico de la partida** = suma de lo ejecutado ÷ cantidad total de la partida.
- **Desviación** = ejecutado acumulado − programado acumulado. Si es negativa, la partida va atrasada.
- Lo no ejecutado queda como saldo pendiente. Reagenda lo muestra y recalcula el consumo previsto; no cambia el plan por su cuenta.
- Si el parte diario no se cargó, el avance de esa jornada es **desconocido**, no cero. Reagenda se lo recuerda al jefe de terreno.

En el ejemplo, si el lunes se ejecutan 80 m² en vez de 100 m², el avance es 16 % contra 20 % programado, la desviación es −20 m² y quedan 20 m² de material sin consumir en bodega.

## Cómo anticipar un quiebre de stock

El lunes hay **300 m² en bodega**, el 60 % del total. El proveedor se comprometió a entregar los **200 m² restantes el miércoles por la tarde**. Para esta proyección se supone que cada metro cuadrado instalado consume un metro cuadrado de material, sin mermas ni otras restricciones.

| Jornada | Stock inicial | Consumo previsto | Recepción prevista | Stock final previsto |
|---|---:|---:|---:|---:|
| Lunes | 300 m² | 100 m² | 0 m² | 200 m² |
| Martes | 200 m² | 100 m² | 0 m² | 100 m² |
| Miércoles | 100 m² | 100 m² | 200 m² | 200 m² |
| Jueves | 200 m² | 100 m² | 0 m² | 100 m² |
| Viernes | 100 m² | 100 m² | 0 m² | 0 m² |

El stock inicial cubre hasta el cierre del miércoles. **La primera asignación que depende del despacho es la del jueves a las 08:00**, cuando ambas cuadrillas necesitan material. Si el despacho se cumple, pueden terminar el viernes.

Si se repiten los horarios del lunes y la entrega se posterga hasta el jueves a las 13:00, el saldo al cierre del día podría ocultar un faltante de **50 m² durante la mañana**. Cada cuadrilla tendría 25 m² programados y la bodega estaría vacía.

Ante un cambio en la entrega o en el avance registrado, Reagenda recalcula el saldo antes de cada bloque, distingue las recepciones previstas de las confirmadas y avisa al jefe de terreno qué cuadrillas quedarían sin material y desde cuándo. El jefe de terreno decide si acepta otra actividad antes de cambiar el plan.
