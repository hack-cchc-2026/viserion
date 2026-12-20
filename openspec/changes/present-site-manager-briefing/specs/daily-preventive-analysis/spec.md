# Spec Delta

## ADDED Requirements

### Requirement: Registro de revisión terminada

Cada revisión preventiva completada para una obra SHALL dejar un registro de revisión terminada con la revisión de la obra, el origen (corrida diaria, revisión al entrar o «Revisar ahora») y la hora simulada de la obra. Esto incluye las del lote diario y las iniciadas por una persona. Si la obra estaba en pausa o la revisión falló, no SHALL registrarse como terminada. El registro SHALL usar el historial existente de la obra, sin un modelo de persistencia nuevo.

#### Scenario: Corrida diaria completada

- **WHEN** el lote diario completa el análisis de una obra activa
- **THEN** queda un registro de revisión terminada para la revisión actual de esa obra, con origen corrida diaria.

#### Scenario: Obra en pausa durante el lote

- **WHEN** el lote diario procesa una obra en pausa
- **THEN** no se registra una revisión terminada para esa obra, y el resultado del lote sigue identificando la pausa.

#### Scenario: Corrida repetida en la misma revisión

- **WHEN** el lote vuelve a procesar una obra cuya revisión actual ya tiene una revisión terminada
- **THEN** no se duplican avisos ni consultas, y el registro más reciente indica la hora de la última revisión.
