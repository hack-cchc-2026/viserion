# Spec Delta

## Purpose

Permitir que los responsables de compra, bodega y suministro reciban avisos del agente en el chat interno de la obra.

## MODIFIED Requirements

### Requirement: Cuentas de demostración

La demo SHALL persistir una cuenta por actor habilitado del directorio de obra, con correo sintético único, contraseña sintética y rol canónico. Varios actores pueden compartir un rol. La carga repetida SHALL conservar credenciales existentes y actualizar el estado de acceso configurado para cada actor.

#### Scenario: Carga repetida

- **WHEN** el seed se ejecuta varias veces para una obra que contiene a Luis y Diego como subcontratistas
- **THEN** quedan cuentas distintas para ambos actores, con correos únicos y el mismo rol canónico.

#### Scenario: Reinicio de la obra

- **WHEN** la obra se restablece a su versión inicial
- **THEN** las cuentas y sesiones existentes se conservan.

### Requirement: Inicio de sesión habilitado

El sistema SHALL crear sesiones para cuentas habilitadas de administración, terreno, compras, bodega y subcontratistas. El proveedor MUST NOT iniciar sesión en la aplicación.

#### Scenario: Credenciales habilitadas

- **WHEN** Ana, Carla, Paula, Marta, Luis o Diego ingresa sus credenciales sintéticas
- **THEN** obtiene la sesión, actor, rol y obra asociados a su propia cuenta y llega al chat interno.

#### Scenario: Credenciales inválidas o rol no habilitado

- **WHEN** Rosa presenta credenciales válidas de proveedor, o se presentan credenciales inválidas
- **THEN** se rechaza el acceso y no se crea una sesión.

### Requirement: Permisos comprobados por el servidor

Las API SHALL derivar actor, rol y obra de la sesión. Acceder al chat no concede permisos administrativos, pausa, carga o reinicio, ni aprobación de propuestas fuera del rol de terreno.

#### Scenario: Acciones autorizadas

- **WHEN** un actor solicita una acción permitida para su rol y la obra asociada a su sesión
- **THEN** el servidor valida la sesión y el permiso antes de ejecutar la operación.

#### Scenario: Actor del chat intenta acción administrativa

- **WHEN** Paula, Marta, Luis o Diego intenta cargar o reiniciar la obra, pausar el agente o aprobar una propuesta
- **THEN** el servidor deniega la acción y el estado de la obra no cambia.

#### Scenario: Acción fuera de rol u obra

- **WHEN** un actor intenta consultar otra obra, suplantar otro actor, cargar o reiniciar la obra sin ser administración, o aprobar una propuesta sin ser terreno
- **THEN** el servidor deniega la operación y no devuelve datos restringidos ni cambia el estado.

#### Scenario: Sin sesión válida

- **WHEN** se solicita una operación protegida sin sesión válida
- **THEN** se deniega la operación sin entregar datos.
