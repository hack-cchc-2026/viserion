# Spec Delta

## Purpose

Construir una revisión de obra confiable a partir de registros sintéticos.

## ADDED Requirements

### Requirement: Revisión de entradas

El sistema SHALL vincular actividad, frente, cuadrilla, necesidad, inventario, reserva, línea de compra y responsables por identificadores de la misma obra antes de habilitar el cálculo.

#### Scenario: Carga coherente

- **WHEN** se confirma una revisión con claves válidas, unidades compatibles y cantidades no negativas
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
