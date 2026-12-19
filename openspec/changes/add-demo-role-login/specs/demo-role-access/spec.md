# Spec Delta

## Purpose

Identifica a quienes operan la obra sintética y limita las lecturas y acciones del caso cero al rol autorizado.

## ADDED Requirements

### Requirement: Cuentas de demostración

La demo SHALL persistir en SQLite una cuenta con usuario, contraseña sintética en texto plano y rol canónico por cada valor de `CANONICAL_ROLES`.

#### Scenario: Carga repetida

- **WHEN** la carga inicial se ejecuta más de una vez
- **THEN** están disponibles seis cuentas estables sin duplicados.

#### Scenario: Reinicio de la obra

- **WHEN** la obra se restablece a su versión inicial
- **THEN** las cuentas y sus roles permanecen.

### Requirement: Inicio de sesión habilitado

El sistema SHALL crear una sesión vinculada a la cuenta solo para credenciales válidas de los roles `admin` y `site_manager`.

#### Scenario: Credenciales habilitadas

- **WHEN** Ana o Carla inicia sesión con credenciales válidas
- **THEN** obtiene el rol asignado y conserva la sesión tras recargar.

#### Scenario: Credenciales inválidas o rol no habilitado

- **WHEN** se presentan credenciales incorrectas o las credenciales válidas de otro rol canónico
- **THEN** se rechaza el acceso y no se crea una sesión autenticada.

### Requirement: Cierre de sesión

El sistema SHALL invalidar la sesión al cerrar y exigir autenticación para vistas y operaciones protegidas.

#### Scenario: Sesión revocada

- **WHEN** se intenta reutilizar una sesión cerrada en una vista protegida
- **THEN** se exige iniciar sesión y no se entregan datos.

### Requirement: Permisos comprobados por el servidor

El servidor SHALL derivar actor, rol y obra de la sesión, y comprobar permisos en cada lectura y acción protegida.

#### Scenario: Acciones autorizadas

- **WHEN** administración pausa el agente o terreno aprueba una propuesta vigente
- **THEN** se atribuye la acción al actor de la sesión y la aprobación queda pendiente de la conformidad de la empresa.

#### Scenario: Acción fuera de rol u obra

- **WHEN** terreno solicita el historial administrativo, intenta pausar, suplanta otro actor en la petición o solicita otra obra
- **THEN** se deniega la operación y no cambia el estado ni se devuelven datos restringidos.

#### Scenario: Sin sesión válida

- **WHEN** se solicita una operación protegida sin sesión válida
- **THEN** se deniega la operación sin entregar datos.
