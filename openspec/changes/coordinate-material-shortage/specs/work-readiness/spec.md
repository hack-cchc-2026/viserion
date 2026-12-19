# Spec Delta

## Purpose

Determinar qué actividad queda en riesgo y qué trabajo alternativo es viable.

## ADDED Requirements

### Requirement: Cobertura por fecha

El sistema SHALL asignar por orden de necesidad stock libre y saldos confirmados a tiempo sin duplicar recepciones ni reservas.

#### Scenario: Parcial a tiempo

- **WHEN** A requiere 65 el día 17 y B 55 el 18, con stock cero y entregas de 70 el 16 y 50 el 21
- **THEN** A queda cubierta en proyección y B tiene 5 disponibles y 50 faltantes.

#### Scenario: Recepción reservada

- **WHEN** las 70 ya se recibieron y 20 están reservadas para otro trabajo sin otros ingresos a tiempo
- **THEN** solo 50 quedan libres, faltan 15 para A y 55 para B y no se vuelve a sumar el despacho.

### Requirement: Elegibilidad del frente

El sistema SHALL comprobar material compatible libre, predecesoras, liberación, restricciones y aptitud y disponibilidad de la cuadrilla para la fecha propuesta.

#### Scenario: Frente viable

- **WHEN** el piso 6 cumple todos los controles para el viernes
- **THEN** se propone como alternativa con evidencia sin reservar ni cambiar el plan.

#### Scenario: Falta evidencia

- **WHEN** una liberación está pendiente
- **THEN** se indica por confirmar y se identifica al responsable sin permitir aprobar ese frente.

#### Scenario: Sin salida

- **WHEN** todos los frentes están bloqueados
- **THEN** se explican los impedimentos sin inventar una alternativa.
