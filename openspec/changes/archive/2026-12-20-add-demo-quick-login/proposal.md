# Proposal

## Why

Leadway está en producción como demo funcional en https://leadway.donkelab.es. Hoy, para entrar, el jurado o cualquier persona que la pruebe debe conocer y escribir un correo y una contraseña sintéticos. Eso frena la demo y obliga a repartir credenciales por fuera. Se busca entrar con un clic eligiendo a la persona del caso cero, como en otras demos del equipo.

Evidencia: la pantalla actual (`/iniciar-sesion`) solo ofrece el formulario de correo y contraseña. Las seis cuentas con acceso web ya existen en la base de producción (verificado el 2026-12-20).

Hipótesis `[H]`: el acceso con un clic acorta la entrada del jurado a la demo y deja ver el caso cero desde varios cargos en la misma sesión de evaluación.

## What Changes

- Nueva variable de entorno de servidor `LEADWAY_DEMO_LOGIN` con valores `true` o `false`. Cualquier valor distinto de `true`, o su ausencia, equivale a `false`.
- Con `LEADWAY_DEMO_LOGIN=true`, la pantalla de inicio de sesión muestra una tarjeta por cada cuenta de demostración con acceso web: nombre, cargo y organización. Elegir una tarjeta inicia sesión con las credenciales de esa cuenta por el mismo camino que el formulario.
- El formulario de correo y contraseña se mantiene en ambos modos.
- Con `LEADWAY_DEMO_LOGIN=false`, la pantalla queda igual que hoy y la respuesta no incluye nombres de cuentas ni contraseñas.
- Fuera de alcance: entrar sin contraseña, cambiar permisos o roles, mostrar al proveedor (Rosa), cambiar el selector de obra y usar la variable para otros comportamientos de demo.

## Capabilities

### New Capabilities

- (ninguna)

### Modified Capabilities

- `demo-role-access`: agrega el requisito de acceso rápido de demostración en la pantalla de inicio de sesión, controlado por `LEADWAY_DEMO_LOGIN`.

## Impact

- `packages/db/src/s0`: nueva lectura de cuentas habilitadas con sus credenciales, solo para el acceso rápido.
- `packages/app-web/src/app/iniciar-sesion`: tarjetas de acceso rápido junto al formulario existente. Reutiliza la acción `signIn` de `lib/auth`.
- `.env.example` y configuración de Coolify: se documenta `LEADWAY_DEMO_LOGIN` (apagada por defecto). Encenderla en producción requiere autorización de despliegue.
- Sin cambios en `schema.prisma` ni en `v1.1.schemas.ts`: usa `DemoAccount` tal como existe.
- Hack CChC: mejora la experiencia de demo y la facilidad de evaluación del prototipo funcional.
