# Spec Delta

## Purpose

Coordinar una decisión humana y conservar su historia sin alterar la línea base.

## ADDED Requirements

### Requirement: Revisión humana

El sistema SHALL permitir al jefe de terreno corregir, rechazar o aprobar una propuesta vigente y limitar esas acciones a su rol.

#### Scenario: Corrección

- **WHEN** Carla informa que el piso 4 está bloqueado
- **THEN** se registra la corrección, se invalida la propuesta anterior y se ofrece el piso 6 si es viable.

#### Scenario: Rechazo

- **WHEN** Carla rechaza la opción
- **THEN** se cierra con motivo sin cambiar el plan ni reservar.

#### Scenario: Rol incorrecto

- **WHEN** el proveedor intenta aprobar
- **THEN** se deniega la acción y se conserva el estado.

### Requirement: Conformidad y vigencia

El sistema SHALL exigir aprobación vigente y conformidad del subcontratista para reasignar su cuadrilla, revalidando los controles al aplicar.

#### Scenario: Espera

- **WHEN** Carla aprueba para la cuadrilla de Luis
- **THEN** se solicita conformidad a Luis y el plan continúa intacto.

#### Scenario: Confirmación

- **WHEN** Luis confirma dos veces la misma revisión todavía viable
- **THEN** se crea una sola versión del plan con B1 y B2 en el piso 6, sin duplicar reservas ni avisos internos.

#### Scenario: Cambio concurrente

- **WHEN** cambia el stock o se revoca la liberación antes de aprobar o confirmar
- **THEN** se bloquea esa versión y se exige recálculo y nueva aprobación.

#### Scenario: Negativa

- **WHEN** Luis declina
- **THEN** se conserva el plan sin reserva nueva y se informa a Carla.

### Requirement: Historial verificable

El sistema SHALL conservar en SQLite mediante Prisma la línea base por partida y una secuencia de decisiones con actor, instante, motivo, evidencia y versión.

#### Scenario: Reconstrucción

- **WHEN** Ana abre P-TAB tras reiniciar la aplicación después de corregir y aceptar el cambio
- **THEN** se distinguen la respuesta, el cálculo, las propuestas, ambas autorizaciones y el plan resultante.

### Requirement: Pausa del administrador

El sistema SHALL permitir al administrador de obra configurar y pausar al agente y MUST NOT enviar mensajes, proponer ni aplicar cambios durante la pausa.

#### Scenario: Revisión o mensaje en pausa

- **WHEN** Ana pausa y se solicita una revisión, vence un recordatorio o llega una confirmación de Luis
- **THEN** se registra el bloqueo y permanecen sin cambios las bandejas de salida, propuestas, plan y reservas.

#### Scenario: Control por rol

- **WHEN** un proveedor intenta reanudar el agente
- **THEN** se deniega la acción y se mantiene la pausa.
