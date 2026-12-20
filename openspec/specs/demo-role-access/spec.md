# Demo role access

## Purpose

Identifica a quienes operan la obra sintética y limita las lecturas y acciones del caso cero al rol autorizado.

## Requirements

### Requirement: Cuentas de demostración

La demo SHALL persistir en SQLite una cuenta con correo electrónico sintético único, contraseña sintética en texto plano y rol canónico por cada valor de `CANONICAL_ROLES`.

#### Scenario: Carga repetida

- **WHEN** la carga inicial se ejecuta más de una vez
- **THEN** están disponibles las mismas seis cuentas, cada una con un correo electrónico distinto.

#### Scenario: Reinicio de la obra

- **WHEN** la obra se restablece a su versión inicial
- **THEN** las cuentas y sus roles permanecen.

### Requirement: Inicio de sesión habilitado

El sistema SHALL crear una sesión vinculada a la cuenta solo cuando el correo electrónico y la contraseña correspondan a una cuenta de rol `admin` o `site_manager`.

#### Scenario: Credenciales habilitadas

- **WHEN** Ana o Carla ingresa el correo electrónico y la contraseña de su cuenta
- **THEN** obtiene el rol asignado y conserva la sesión tras recargar.

#### Scenario: Credenciales inválidas o rol no habilitado

- **WHEN** se presenta un correo electrónico desconocido, una contraseña incorrecta o el correo electrónico y la contraseña válidos de otro rol canónico
- **THEN** se rechaza el acceso y no se crea una sesión autenticada.

### Requirement: Pantalla de inicio de sesión

La portada pública SHALL ofrecer acceso a un formulario con campos de correo electrónico y contraseña, un control de envío y estados de envío y error perceptibles con teclado y tecnologías de asistencia.

#### Scenario: Entrada desde la portada

- **WHEN** Ana o Carla abre el formulario desde la portada e introduce credenciales válidas
- **THEN** la aplicación confirma el ingreso y conserva la sesión autenticada. El incremento no requiere que exista el selector de obra ni el panel de `add-case-zero-backoffice`.

#### Scenario: Acceso rechazado en el formulario

- **WHEN** el servidor rechaza las credenciales enviadas desde el formulario
- **THEN** la pantalla anuncia el mismo error tanto para credenciales inválidas como para un rol inhabilitado, conserva el correo, vacía la contraseña, señala su campo como inválido y permite reintentar sin avanzar a la selección de obra.

#### Scenario: Sesión terminada

- **WHEN** una persona cierra sesión o intenta regresar a una vista protegida con una sesión vencida
- **THEN** la pantalla muestra "Tu sesión terminó. Inicia sesión de nuevo." y permite volver a ingresar.

### Requirement: Cierre de sesión

El sistema SHALL invalidar la sesión al cerrar y exigir autenticación para vistas y operaciones protegidas.

#### Scenario: Sesión revocada

- **WHEN** se intenta reutilizar una sesión cerrada en una vista protegida
- **THEN** se exige iniciar sesión y no se entregan datos.

### Requirement: Permisos comprobados por el servidor

El servidor SHALL derivar actor, rol y obra de la sesión, y comprobar permisos en las API disponibles de lectura, carga y reinicio de la obra sintética.

#### Scenario: Acciones autorizadas

- **WHEN** Ana consulta, carga o reinicia la obra sintética con su sesión vigente
- **THEN** la operación usa su obra autorizada y las cargas y reinicios quedan atribuidos a su actor.

#### Scenario: Acción fuera de rol u obra

- **WHEN** Carla intenta consultar, cargar o reiniciar la obra por las API administrativas, Ana suplanta otro actor en la petición o solicita otra obra
- **THEN** se deniega la operación y no cambia el estado ni se devuelven datos restringidos.

#### Scenario: Sin sesión válida

- **WHEN** se solicita una operación protegida sin sesión válida
- **THEN** se deniega la operación sin entregar datos.
