# Spec Delta

## Purpose

Obtener una respuesta trazable del responsable del suministro antes del consumo.

## ADDED Requirements

### Requirement: Consulta anticipada

El agente SHALL consultar una sola vez por línea y revisión pendiente al responsable identificado en el canal de prueba.

#### Scenario: Revisión repetida

- **WHEN** se revisa dos veces la misma línea sin entrega confirmada con responsable conocido
- **THEN** aparece una sola consulta con línea, material, cantidad y fecha requerida.

#### Scenario: Responsable incierto

- **WHEN** se desconoce quién suministra
- **THEN** se solicita aclaración interna sin contactar a terceros ni presumir faltante por ausencia de OC.

### Requirement: Interpretación de compromisos

El sistema SHALL conservar el mensaje original y aceptar solo tramos validados por línea, cantidad, unidad y fecha inequívoca, sin aumentar existencias.

#### Scenario: Respuesta parcial

- **WHEN** el proveedor informa 70 planchas para el 16 de diciembre de 2026 y 50 para el 21 sobre una línea de 120
- **THEN** quedan dos tramos fechados vinculados al mensaje y el stock físico no cambia.

#### Scenario: Ambigüedad

- **WHEN** llega «quizá el lunes» o la interpretación excede el saldo abierto
- **THEN** se pide aclaración sin alterar lo confirmado.

#### Scenario: Repetición o desfase

- **WHEN** se recibe el mismo evento dos veces o una versión anterior
- **THEN** se conserva el último compromiso válido sin sumar cantidades ni retroceder de versión.
