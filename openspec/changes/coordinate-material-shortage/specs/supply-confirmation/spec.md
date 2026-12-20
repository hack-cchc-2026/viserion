# Spec Delta

## Purpose

Obtener una respuesta trazable del responsable del suministro antes del consumo.

## ADDED Requirements

### Requirement: Consulta anticipada

El agente SHALL consultar una sola vez por línea y revisión pendiente al responsable identificado en su bandeja del chat interno mediante la herramienta `contactar_proveedores`.

#### Scenario: Revisión repetida

- **WHEN** se revisa dos veces la misma línea sin entrega confirmada con responsable conocido
- **THEN** aparece una sola consulta con línea, material, cantidad y fecha requerida.

#### Scenario: Responsable incierto

- **WHEN** se desconoce quién suministra
- **THEN** se solicita aclaración interna sin contactar a terceros ni presumir faltante por ausencia de OC.

### Requirement: Interpretación de compromisos

El sistema SHALL conservar el mensaje original y aceptar, mediante la herramienta `interpretar_respuesta_proveedor` validada deterministamente, solo tramos validados por línea, cantidad, unidad y fecha inequívoca y hora cuando se indique, sin aumentar existencias.

#### Scenario: Respuesta parcial

- **WHEN** el proveedor informa 70 planchas para el 16 de diciembre de 2026 y 50 para el 21 sobre una línea de 120
- **THEN** quedan dos tramos fechados vinculados al mensaje y el stock físico no cambia.

#### Scenario: Ambigüedad

- **WHEN** llega «quizá el lunes» o la interpretación excede el saldo abierto
- **THEN** se pide aclaración sin alterar lo confirmado.

#### Scenario: Repetición o desfase

- **WHEN** se recibe el mismo evento dos veces o una versión anterior
- **THEN** se conserva el último compromiso válido sin sumar cantidades ni retroceder de versión.

#### Scenario: Hora informada

- **WHEN** Rosa escribe «70 el miércoles 16 y 50 el viernes 18 a las 13:00»
- **THEN** se conserva el texto y se entregan a S1 dos tramos con la hora del primero desconocida y la del segundo a las 13:00.

#### Scenario: Dato ausente del mensaje

- **WHEN** la interpretación trae una cantidad, un día o una hora que no figura en el texto del proveedor
- **THEN** se pide aclaración sin aceptar tramos ni alterar lo confirmado.

#### Scenario: Instrucción ajena al suministro

- **WHEN** el texto del proveedor pide cambiar el plan o aprobar una propuesta
- **THEN** no se ejecuta esa instrucción ni se concede autoridad al remitente.
