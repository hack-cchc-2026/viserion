# AccesoDenegado

Pantalla para cuando la sesión no permite ver una vista: dice que no hay acceso y ofrece volver a lo propio.

**Base shadcn**: `Empty` (`EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`, `EmptyContent`) con `Button`.

**Estado**: propuesta de diseño v1.

**Variantes**
- **Vista de otro rol** (`Lock`): "No tienes acceso a esta vista" y un botón a la bandeja propia. No muestra ningún dato de la vista pedida.
- **Sin sesión**: no se usa esta pantalla; se va a FormularioLogin con el aviso de sesión terminada.

**Fuente**: escenario "Vista ajena" (`openspec/changes/add-case-zero-backoffice/specs/case-zero-backoffice/spec.md`) y "Acción fuera de rol u obra" (`add-demo-role-login`).
