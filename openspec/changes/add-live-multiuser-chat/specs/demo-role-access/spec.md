# Spec Delta

## MODIFIED Requirements

### Requirement: Inicio de sesión habilitado

El sistema SHALL crear sesiones para cuentas habilitadas de administración, terreno, compras, bodega, subcontratistas y proveedor. Los cargos internos y los subcontratistas SHALL llegar al chat interno. El proveedor SHALL llegar a una vista propia limitada a su conversación con el agente y MUST NOT acceder al chat interno.

#### Scenario: Credenciales habilitadas

- **WHEN** Ana, Carla, Paula, Marta, Luis o Diego ingresa sus credenciales sintéticas
- **THEN** obtiene la sesión, actor, rol y obra asociados a su propia cuenta y llega al chat interno.

#### Scenario: Proveedor habilitado

- **WHEN** Rosa ingresa sus credenciales sintéticas de proveedor
- **THEN** obtiene la sesión de `ACT-PROV` y llega a su conversación con el agente, no al chat interno.

#### Scenario: Credenciales inválidas o rol no habilitado

- **WHEN** se presentan credenciales inválidas o de una cuenta deshabilitada
- **THEN** se rechaza el acceso y no se crea una sesión.

#### Scenario: Recarga de cuentas existentes

- **WHEN** la carga inicial se ejecuta sobre una base donde la cuenta de Rosa tenía el acceso deshabilitado
- **THEN** la cuenta de Rosa queda habilitada y las demás cuentas conservan su acceso.

### Requirement: Permisos comprobados por el servidor

Las API SHALL derivar actor, rol y obra de la sesión. Acceder al chat no concede permisos administrativos, pausa, carga o reinicio, ni aprobación de propuestas fuera del rol de terreno. El subcontratista dueño de la cuadrilla afectada SHALL poder confirmar o declinar la conformidad de su cuadrilla. El proveedor SHALL acceder solo a su propia conversación.

#### Scenario: Acciones autorizadas

- **WHEN** un actor solicita una acción permitida para su rol y la obra asociada a su sesión
- **THEN** el servidor valida la sesión y el permiso antes de ejecutar la operación.

#### Scenario: Actor del chat intenta acción administrativa

- **WHEN** Paula, Marta, Luis o Diego intenta cargar o reiniciar la obra, pausar el agente o aprobar una propuesta
- **THEN** el servidor deniega la acción y el estado de la obra no cambia.

#### Scenario: Acción fuera de rol u obra

- **WHEN** un actor intenta consultar otra obra, suplantar otro actor, cargar o reiniciar la obra sin ser administración, aprobar una propuesta sin ser terreno, o confirmar una cuadrilla de la que no es dueño
- **THEN** el servidor deniega la operación y no devuelve datos restringidos ni cambia el estado.

#### Scenario: Proveedor fuera de su alcance

- **WHEN** Rosa intenta abrir el chat interno, la bandeja, el panel de administración, la revisión o el reinicio de la obra, o la conversación de otra persona
- **THEN** se deniega la operación sin entregar datos de la obra, del plan ni de otras conversaciones.

#### Scenario: Sin sesión válida

- **WHEN** se solicita una operación protegida sin sesión válida
- **THEN** se deniega la operación sin entregar datos.
