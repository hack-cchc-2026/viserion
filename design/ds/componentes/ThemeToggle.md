# ThemeToggle

Botón redondo que alterna entre modo claro y oscuro y guarda la elección en `localStorage` (clave `tema`).

**Base shadcn**: hoy es un botón propio; se puede pasar a `Button variant="outline" size="icon"`.

**Estado**: existe en `packages/app-web/src/components/actions/ThemeToggle.tsx` (antes `BotonTema`).

**Cuándo usarlo**: una sola vez, al final del encabezado (`ml-auto`). Sin elección guardada, la app parte en modo claro.

**Qué aporta quien lo usa**: nada; no recibe props. Requiere que el layout inyecte `THEME_SCRIPT` en `<head>` para aplicar el tema guardado antes de pintar.

**Forma**: 36px (`size-9`), `rounded-full`, borde `border-texto/15`, ícono `lucide-react` de 16px: luna en modo claro, sol en oscuro. Hover `bg-superficie`. Foco visible con contorno de 2px en `lw-teal`, separado 2px.

**Con shadcn**: se puede reescribir como `<Button variant="outline" size="icon" className="rounded-full">`, sin cambiar su comportamiento.

**Accesibilidad**: `aria-label` y `title` dicen la acción ("Cambiar a modo oscuro" / "Cambiar a modo claro"); el ícono lleva `aria-hidden`.
