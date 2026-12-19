# Spec Delta

## Purpose

Mostrar qué partida queda expuesta, desde qué bloque y con qué evidencia.

## ADDED Requirements

### Requirement: Cobertura al inicio del bloque

El sistema SHALL calcular el consumo por asignación multiplicando cantidad programada por consumo unitario. SHALL distribuir por orden de inicio el stock libre y, por separado, proyectar entregas pendientes a tiempo, sin duplicar reservas, recepciones ni consumos.

#### Scenario: Entrega parcial de P-TAB

- **WHEN** A1 y A2 requieren 35 y 30 el jueves 17, B1 y B2 requieren 30 y 25 el viernes 18 y con stock cero Rosa promete 70 el 16 y 50 el 21
- **THEN** A1 y A2 quedan cubiertas en proyección, B1 tiene 5 de 30 y B2 tiene 0 de 25. Se muestran cuadrilla, frente, primer déficit a las 08:00 del viernes y 50 faltantes en total.

#### Scenario: Variación de cantidades

- **WHEN** Rosa cambia los tramos del caso P-TAB a 80 el miércoles 16 y 40 el lunes 21
- **THEN** B1 tiene 15 de 30 y B2 tiene 0 de 25, con un déficit total de 40 planchas.

#### Scenario: Entrega al inicio del segundo bloque

- **WHEN** de las 120 planchas se prometen 70 para el 16 y 50 para el viernes 18 a las 13:00
- **THEN** faltan 25 en B1 y B2 queda cubierta en proyección sin aumentar el stock físico.

#### Scenario: Reserva ajena

- **WHEN** se reciben las primeras 70, hay 20 reservadas para otro trabajo y el resto llega el 21
- **THEN** quedan 50 libres, se cubre A1 y faltan 15 en A2, 30 en B1 y 25 en B2.

#### Scenario: Recepción sin hora con criterio conservador

- **WHEN** está configurada la regla provisional P2 y bodega informa una recepción del viernes sin hora
- **THEN** esa recepción solo cuenta desde la jornada siguiente.

#### Scenario: Demanda simultánea sin prioridad

- **WHEN** dos cuadrillas necesitan 25 m² cada una al mismo tiempo y solo hay 30 m² libres
- **THEN** se muestra el déficit conjunto de 20 m² y las dos demandas, dejando el reparto pendiente de terreno.

### Requirement: Estado y evidencia por partida

El sistema SHALL mostrar avance, estado, motivo y evidencia de las partidas en la ventana de anticipación al revisar o recibir datos nuevos.

#### Scenario: Cobertura física y proyectada

- **WHEN** una partida cuenta con material físico libre suficiente y otra depende de promesas a tiempo
- **THEN** la primera aparece cubierta en verde y la segunda en riesgo en amarillo.

#### Scenario: Faltante o incertidumbre

- **WHEN** una partida tiene déficit comprobado en un bloque y otra tiene saldos contradictorios
- **THEN** la primera aparece roja con el bloque afectado y la segunda por verificar sin certificar disponibilidad.

### Requirement: Restricciones según el suministrador

El sistema SHALL detectar la falta de OC propia para la cubicación de la constructora y MUST NOT exigir OC al subcontratista. Para este último SHALL controlar el plazo de aviso a bodega.

#### Scenario: Compra propia pendiente

- **WHEN** P-CER está dentro de la ventana y su requerimiento de la constructora no tiene OC
- **THEN** se abre una restricción de compra para abastecimiento.

#### Scenario: Pintura del subcontratista

- **WHEN** vence el plazo configurado de P-PIN sin aviso de Diego
- **THEN** se abre la restricción por aviso pendiente sin alertar por ausencia de OC propia.
