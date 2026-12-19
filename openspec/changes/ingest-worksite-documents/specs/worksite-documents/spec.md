# Spec Delta

## Purpose

Proponer datos de obra verificables a partir de EETT y cubicaciones, con evidencia que una persona pueda contrastar antes de incorporar los datos.

## ADDED Requirements

### Requirement: Sugerencias documentales con evidencia

El sistema SHALL permitir a oficina técnica iniciar el análisis de una versión autorizada de un archivo de su obra. SHALL mostrar el tipo sugerido y, para EETT y cubicación, los datos y vínculos candidatos con una referencia verificable a la versión y al pasaje de origen.

#### Scenario: EETT y cubicación de tabiques

- **WHEN** oficina técnica solicita analizar documentos sintéticos de P-TAB cuyas fuentes identifican planchas de yeso-cartón y cantidades de 65 para piso 5 norte y 55 para piso 5 sur
- **THEN** se sugieren el tipo de cada documento, los materiales y las cantidades y unidades respaldadas, vinculadas a la partida y los frentes candidatos de la misma obra, con su página, tabla o fila disponible.

#### Scenario: Archivo de otra obra

- **WHEN** la versión solicitada pertenece a otra obra fuera del permiso del usuario
- **THEN** el sistema rechaza el análisis y no devuelve contenido ni sugerencias del archivo.

#### Scenario: Lectura incompleta o fallida

- **WHEN** una tabla no se puede leer por completo o la fuente no indica cantidad o unidad
- **THEN** se informa el fallo o dato pendiente, sin completar valores por inferencia ni presentar el resultado como apto para incorporar.

#### Scenario: Tipo fuera del piloto

- **WHEN** el archivo corresponde a una OC, una guía u otro tipo distinto de EETT o cubicación
- **THEN** se indica que está fuera del alcance y el archivo queda sin generar un borrador de datos para S0.

### Requirement: Revisión previa a la incorporación

El sistema SHALL permitir que oficina técnica corrija, acepte o rechace sugerencias con atribución. Solo datos aceptados, respaldados y con vínculos inequívocos SHALL pasar como borrador a S0. El análisis MUST NOT publicar una revisión de obra ni modificar inventario, compromisos o plan.

#### Scenario: Cubicación aceptada

- **WHEN** oficina técnica acepta un dato respaldado con identidad y unidad válidas
- **THEN** S0 recibe un único borrador atribuible a esa versión y evidencia, sin efecto en la vigilancia hasta que el administrador confirme una revisión válida.

#### Scenario: Vínculo ambiguo o fuentes en conflicto

- **WHEN** dos frentes de la obra coinciden con la referencia de origen o dos fuentes vigentes discrepan sobre una cantidad
- **THEN** se muestran los candidatos o las evidencias en conflicto, el dato queda pendiente hasta una resolución atribuida y se conserva la revisión de obra anterior.

#### Scenario: Archivo reemplazado

- **WHEN** cambia la versión del archivo antes de aceptar
- **THEN** se impide aceptar la sugerencia anterior y se solicita revisar la evidencia de la nueva versión.

#### Scenario: Instrucción dentro del documento

- **WHEN** el contenido del archivo solicita enviar mensajes, aprobar cambios o mutar datos
- **THEN** la instrucción se trata como contenido del archivo y no se ejecuta ninguna de esas acciones.
