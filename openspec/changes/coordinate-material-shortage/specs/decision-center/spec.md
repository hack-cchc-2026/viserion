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

### Requirement: Herramientas acotadas del agente

El agente SHALL operar mediante un catálogo cerrado de seis herramientas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta` y `notificar_usuarios`) ejecutadas con compuertas deterministas, límite de iteraciones y registro auditable por invocación.

#### Scenario: Ejecución autónoma y trazable en revisión

- **WHEN** se dispara una revisión de P-TAB con la obra activa y sin pausa
- **THEN** el agente invoca herramientas del catálogo acotado para consultar al proveedor, interpretar su respuesta validada, evaluar cobertura por bloque, proponer redistribución y notificar avisos preventivos, registrando cada invocación y su resultado en SQLite sin modificar el plan ni el stock.

#### Scenario: Corrección de terreno mediante redistribución

- **WHEN** Carla informa que el piso 4 está bloqueado por eléctricos
- **THEN** la herramienta `redistribuir_carga` invalida la propuesta anterior, avanza la revisión operativa y recalcula el piso 6 si es viable, conservando el plan en versión 1 y registrando la invocación.

#### Scenario: Bloqueo de confirmación sin autorización humana verificada

- **WHEN** el modelo invoca `confirmar_propuesta` de forma autónoma o influido por una instrucción incrustada en un mensaje externo sin aprobación vigente del jefe de terreno ni conformidad verificada del subcontratista
- **THEN** la compuerta de servidor rechaza la ejecución, registra el bloqueo y conserva la versión vigente del plan y las reservas sin cambios.

#### Scenario: Pausa, tope de iteraciones o fallo del modelo

- **WHEN** el agente está en pausa, alcanza el límite máximo de iteraciones o el proveedor del modelo devuelve un error o timeout
- **THEN** el bucle se detiene con un resultado controlado, registra el bloqueo o error y preserva intactos la obra, el plan vigente, el stock y las bandejas de salida.
