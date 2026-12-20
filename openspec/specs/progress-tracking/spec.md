# progress-tracking Specification

## Purpose

Registrar avance atribuible sin confundir ausencia de información con ejecución nula.

## Requirements

### Requirement: Parte diario por asignación

El sistema SHALL permitir únicamente al jefe de terreno registrar cantidad ejecutada y horas hombre por asignación de la jornada y recalcular avance, desviación y consumo previsto por partida.

#### Scenario: Cierre de molduras

- **WHEN** P-MOL tiene 200 m totales y 100 m previos ejecutados según plan y Carla registra 30 m de los 40 previstos hoy con sus horas hombre
- **THEN** se muestran 130 m ejecutados, 65 % real frente a 70 % previsto, desviación de −10 m, 10 m pendientes de la jornada y 70 m restantes en total. Se recalcula la previsión sin modificar plan ni stock físico.

#### Scenario: Reenvío del mismo parte

- **WHEN** se recibe dos veces el mismo parte válido
- **THEN** sus cantidades y horas se suman una sola vez y el registro identifica al autor.

#### Scenario: Parte inválido

- **WHEN** el actor carece de permiso, la asignación corresponde a otra jornada u obra o hay valores negativos
- **THEN** se rechaza el parte indicando el motivo y se conserva el avance anterior.

### Requirement: Seguimiento del cierre pendiente

El agente SHALL recordar al jefe de terreno el parte faltante al vencer el plazo configurado y MUST NOT sustituir por cero el avance desconocido.

#### Scenario: Revisiones repetidas después del cierre

- **WHEN** se revisa dos veces tras la hora límite sin parte y con el agente activo
- **THEN** Carla recibe un solo recordatorio por obra y jornada y el avance del día figura como desconocido.

#### Scenario: Cero informado

- **WHEN** Carla presenta un parte válido con cero ejecutado
- **THEN** se muestra el cero observado y no se envía recordatorio por ausencia de parte.
