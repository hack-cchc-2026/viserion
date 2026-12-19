# Spec Delta

## Purpose

Construir una revisión de obra confiable a partir de registros sintéticos.

## ADDED Requirements

### Requirement: Revisión de entradas

El sistema SHALL vincular etapa, partida, actividad, frente, asignación por bloque, cuadrilla, requerimiento, responsable del suministro, inventario, reservas y líneas de compra aplicables por identificadores de la misma obra antes de habilitar el cálculo.

#### Scenario: Carga coherente

- **WHEN** se confirma una revisión con claves válidas, unidades compatibles y cantidades no negativas, totales de partida positivos y bloques con inicio anterior al fin
- **THEN** se muestra su versión, origen y fecha de observación y se habilita el cálculo.

#### Scenario: Cruce inválido

- **WHEN** una referencia apunta a otra obra o usa una unidad sin conversión aprobada
- **THEN** se identifica la fila y se conserva intacta la revisión anterior.

### Requirement: Datos inciertos

El sistema SHALL distinguir un dato desconocido de un cero observado y conservar evidencias contradictorias.

#### Scenario: Disponibilidad desconocida

- **WHEN** el stock figura vacío
- **THEN** se indica pendiente de verificación y no se certifica disponibilidad.

#### Scenario: Conflicto

- **WHEN** dos fuentes vigentes discrepan sobre el mismo saldo
- **THEN** se muestran ambas y se bloquea el uso del saldo hasta una corrección atribuida.

### Requirement: Origen exclusivo de cada recepción

El sistema SHALL exigir un único origen compatible con obra, material y suministrador de cada recepción física.

#### Scenario: Ingresos parciales de compra propia

- **WHEN** bodega registra dos ingresos distintos de la constructora para la misma línea de OC sin aviso del subcontratista
- **THEN** ambos quedan vinculados a esa línea y se contabilizan una sola vez cada uno.

#### Scenario: Ingreso del subcontratista

- **WHEN** bodega registra una recepción de pintura con el aviso de Diego y sin línea de OC
- **THEN** el ingreso se atribuye al aviso sin exigir la OC del subcontratista.

#### Scenario: Origen inválido

- **WHEN** una recepción trae ambos orígenes, ninguno o uno incompatible con la obra, material o suministrador
- **THEN** se identifica la fila, se rechaza la revisión y se conserva el stock previo.
