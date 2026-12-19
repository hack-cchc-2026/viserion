# SesionActiva

Encabezado con la marca, la obra activa, la persona con su rol y el botón para cerrar sesión.

**Base shadcn**: encabezado propio con `Button variant="outline"` para cerrar sesión.

**Estado**: propuesta de diseño v1. Extiende el encabezado actual de `page.tsx` (isotipo, nombre y ThemeToggle).

**Qué aporta quien lo usa**: nombre de la persona, rol (`roleLabel`: "Jefe de terreno", "Administrador de obra") y obra (`workName`), todo desde la sesión del servidor.

**Reglas**: la identidad viene siempre de la sesión, nunca del cliente. Cerrar sesión revoca la sesión y vuelve a FormularioLogin con el aviso correspondiente.

**Fuente**: requisito "Entrada y navegación" (`openspec/changes/add-case-zero-backoffice/specs/case-zero-backoffice/spec.md`); `packages/db/src/s0/demo-accounts.ts`.
