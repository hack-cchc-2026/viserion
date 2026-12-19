# FormularioLogin

Pantalla de inicio de sesión para las cuentas de demostración: marca, obra, usuario, contraseña y botón Entrar.

**Base shadcn**: `Card` con `Field`, `Input`, `Button` y `Alert variant="destructive"` para el rechazo.

**Estado**: propuesta de diseño v1.

**Estados**
- **Inicial**: campos vacíos, botón primario "Entrar".
- **Enviando**: botón deshabilitado con "Entrando…".
- **Rechazado**: un solo mensaje para credenciales incorrectas y para roles sin acceso web: "No pudimos iniciar sesión con esos datos". No dice cuál falló.
- **Sesión cerrada o vencida**: Aviso informativo arriba: "Tu sesión terminó. Inicia sesión de nuevo."

**Reglas**
- Solo `admin` (Ana) y `site_manager` (Carla) entran a la web.
- Nunca se muestran contraseñas, ni siquiera las de demostración, en la pantalla, registros o respuestas.
- Se indica que la obra es sintética.

**Qué aporta quien lo usa**: nombre de la obra y el estado que entrega el servidor.

**Fuente**: `openspec/changes/add-demo-role-login/specs/demo-role-access/spec.md` y `design.md`; cuentas de `packages/db/src/s0/demo-accounts.ts`.
