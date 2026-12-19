# Spec Delta

## Purpose

Coordinar las consultas internas de compra y entrega con el responsable correcto.

## ADDED Requirements

### Requirement: Avisos preventivos por responsable

El agente SHALL dirigir cada restricción a su responsable por chat interno una sola vez por tipo, obra, partida, material y revisión, respetando la pausa.

#### Scenario: Revisión repetida de cerámica

- **WHEN** se revisa dos veces P-CER sin OC en la misma revisión
- **THEN** Paula recibe un único aviso con partida, material, cantidad y fecha límite.

#### Scenario: Responsable desconocido

- **WHEN** no se identifica al responsable de la restricción
- **THEN** se solicita aclaración interna sin adivinar destinatario.

### Requirement: Aviso del subcontratista a bodega

El agente SHALL pedir al responsable del subcontratista el aviso pendiente, conservar el original y comunicar a bodega solo datos completos y validados sin aumentar existencias.

#### Scenario: Aviso válido de pintura

- **WHEN** tras la consulta a Diego por P-PIN llega dos veces el mismo mensaje con material, cantidad, unidad, fecha y hora inequívocos
- **THEN** se guarda un aviso, Marta recibe los datos una sola vez, se cierra la restricción de aviso y el stock no cambia.

#### Scenario: Aviso incompleto

- **WHEN** Diego confirma el día sin indicar hora
- **THEN** se pide la hora, la restricción sigue abierta y no se anuncia una entrega confirmada a Marta.
