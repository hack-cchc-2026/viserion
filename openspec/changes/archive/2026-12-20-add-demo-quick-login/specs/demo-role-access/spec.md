# Spec Delta

## ADDED Requirements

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
