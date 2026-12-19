# Pestanas

Selector de vistas en forma de píldoras, para alternar entre Bandeja y Chat.

**Base shadcn**: `Tabs` (`TabsList`, `TabsTrigger`, `TabsContent`).

**Estado**: propuesta de diseño v1.

**Cuándo usarlo**: para dos a cuatro vistas del mismo nivel. Se usa tal cual Tabs de shadcn: la pestaña activa va en `bg-background` sobre la lista en `bg-muted`. Un contador opcional muestra pendientes.

**Accesibilidad**: `role="tablist"`, cada pestaña con `role="tab"` y `aria-selected`; flechas izquierda y derecha para moverse.

**Fuente**: `.tab` / `.tab.on` de `prototypes/reagenda-chat.html` y `reagenda-caso-cero.html`; vistas de terreno en `openspec/changes/add-case-zero-backoffice/specs/case-zero-backoffice/spec.md`.
