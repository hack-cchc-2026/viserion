# Demo role access

## Purpose

Identifica a quienes operan la obra sintética y limita las lecturas y acciones del caso cero al rol autorizado.

## Requirements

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

### Requirement: Acceso rápido de demostración

Con `LEADWAY_DEMO_LOGIN=true`, la pantalla de inicio de sesión SHALL mostrar, debajo del formulario siempre visible, una opción por cada cuenta de demostración con acceso web, con el cargo destacado y el nombre; la organización queda en su nombre accesible. Elegir una opción SHALL iniciar sesión con las credenciales de esa cuenta y con las mismas validaciones del formulario. Cualquier otro valor, o su ausencia, MUST dejar la pantalla sin estas opciones.

#### Scenario: Acceso rápido encendido

- **WHEN** `LEADWAY_DEMO_LOGIN` vale `true` y alguien abre la pantalla de inicio de sesión
- **THEN** ve primero el formulario de correo y contraseña y, debajo, una opción para Ana, Carla, Paula, Marta, Luis y Diego, cada una encabezada por su cargo.

#### Scenario: Elegir una persona

- **WHEN** con el acceso rápido encendido, alguien elige la opción de Carla
- **THEN** obtiene la sesión, actor, rol y obra de la cuenta de Carla, igual que si hubiera escrito sus credenciales, y entra a sus obras por el mismo camino del formulario.

#### Scenario: Proveedor fuera del acceso rápido

- **WHEN** el acceso rápido está encendido
- **THEN** no aparece una opción para Rosa ni para otra cuenta sin acceso web.

#### Scenario: Acceso rápido apagado

- **WHEN** `LEADWAY_DEMO_LOGIN` falta o tiene un valor distinto de `true`
- **THEN** la pantalla muestra solo el formulario y la respuesta no contiene nombres de cuentas, correos ni contraseñas de demostración.

#### Scenario: Cuenta que ya no entra

- **WHEN** se elige una opción cuya cuenta fue inhabilitada o cuyas credenciales cambiaron después de cargar la pantalla
- **THEN** se rechaza el acceso con el mismo mensaje del formulario y no se crea una sesión.
