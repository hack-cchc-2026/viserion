# Spec Delta

## Purpose

Evaluar frentes alternativos a partir del déficit por bloque de monitor-partida-readiness.

## ADDED Requirements

### Requirement: Elegibilidad del frente

El sistema SHALL comprobar material compatible libre, predecesoras, liberación, restricciones y aptitud y disponibilidad de la cuadrilla para cada asignación del bloque propuesto sin sustituir materiales especificados.

#### Scenario: Frente viable

- **WHEN** el piso 6 cumple todos los controles para el viernes
- **THEN** se propone como alternativa con evidencia sin reservar ni cambiar el plan.

#### Scenario: Falta evidencia

- **WHEN** una liberación está pendiente
- **THEN** se indica por confirmar y se identifica al responsable sin permitir aprobar ese frente.

#### Scenario: Sin salida

- **WHEN** todos los frentes están bloqueados
- **THEN** se explican los impedimentos sin inventar una alternativa.
