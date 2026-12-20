# Design

## Context

`packages/db` usa SQLite con Prisma. El contrato v1.1 define seis `CANONICAL_ROLES` y un directorio de actores. Los datos de P-TAB identifican a Ana como `ACT-ADMIN` y a Carla como `ACT-TERRENO`.

## Goals / Non-Goals

**Goals:**

- Resolver la misma identidad para mostrar permisos y atribuir acciones al registro.
- Preservar cuentas durante el reinicio de la obra sintética.

**Non-Goals:**

- Autenticación apta para producción o alta de usuarios desde la interfaz.
- Habilitar acceso web a los otros cuatro roles.

## Decisions

- Guardar cuentas y sesiones en SQLite. Cargar una cuenta por rol canónico de forma repetible, con correo electrónico sintético único y contraseña sintética. Asociar actores existentes del directorio y coordinar con S0 el actor sintético de compras. La carga no sobreescribe credenciales cambiadas.
- El servidor busca la cuenta por correo electrónico y comprueba la contraseña antes de crear una sesión para un rol habilitado.
- La portada pública ofrece "Iniciar sesión". La [pantalla Login v1](../../../../design/pantallas/login-v1.md) aplica [FormularioLogin](../../../../design/ds/componentes/FormularioLogin.md) y presenta en una tarjeta la firma Leadway, la obra sintética y los campos "Correo electrónico" y "Contraseña". Los campos y el botón tienen 48 px de alto. El botón dice "Entrar" y, durante el envío, los controles se deshabilitan y se muestra "Entrando…" con un indicador que respeta la preferencia de movimiento reducido. Ante credenciales inválidas o rol inhabilitado, un mismo aviso encima del formulario anuncia "No pudimos iniciar sesión con esos datos. Revisa tu correo electrónico y contraseña.". El formulario conserva el correo, vacía la contraseña y señala su campo como inválido. Al cerrar la sesión o volver con una sesión vencida, se muestra "Tu sesión terminó. Inicia sesión de nuevo." Un ingreso válido confirma la autenticación en una ruta estable independiente. La selección de obra y el panel se integran después mediante [backoffice](../2026-12-19-add-case-zero-backoffice/design.md).
- La primera versión aplica los patrones Card, Field, Input, Button y Alert de la [guía de diseño](../../../../design/README.md) mediante HTML semántico y los estilos disponibles. Reutilizar el isotipo y la tipografía de Leadway. Usar los roles de [`tema.css`](../../../../packages/app-web/src/styles/tema.css) y los valores de [`tokens.css`](../../../../packages/app-web/src/styles/tokens.css). Verificar foco visible, teclado y legibilidad en pantalla pequeña y en ambos temas.
- Guardar la sesión en la base con vencimiento y un identificador opaco en cookie. Cada petición resuelve la cuenta vigente en servidor. Cerrar sesión revoca el registro.
- Mantener una política fija del servidor. En las API de obra disponibles, `admin` puede leer la revisión, cargarla y reiniciarla; `site_manager` no puede ejecutar estas operaciones administrativas. La bandeja y las decisiones de propuesta se integran en `add-case-zero-backoffice` y `coordinate-material-shortage`. Los otros roles no obtienen sesión. El contexto devuelto a la interfaz incluye identidad y permisos, nunca contraseña o identificador de sesión.
- Construir actor, rol y obra de las operaciones disponibles desde la sesión. Los datos de actor enviados en cuerpos legados no conceden permisos. La validación de pausa, revisión de propuesta y doble conformidad queda con las operaciones de `coordinate-material-shortage`.
- Para entradas de proveedor y subcontratista, usar actores sintéticos mediante el entorno de prueba controlado del dominio y declararlas como simulación.
- Mantener este incremento utilizable sin las páginas de backoffice: el destino posterior al login confirma la identidad autorizada y puede enlazar a la portada hasta que el segundo incremento provea selector y panel. No duplicar ni anticipar esas vistas aquí.

## Risks / Trade-offs

- La contraseña queda legible en la base. Usar solo credenciales sintéticas de demostración y evitar mostrarlas en registros o respuestas.
- El plan actual usa cinco cargos en chat. Acordar el modo de ensayo de proveedor y subcontratista antes de integrar la sesión.

## Migration Plan

Agregar tablas y carga inicial cuando S0 provea el directorio. Verificar base nueva y existente. El reinicio de P-TAB no borra cuentas ni sesiones.
