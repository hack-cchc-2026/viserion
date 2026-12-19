# ThemeToggle

Botón redondo que alterna entre modo claro y oscuro y guarda la elección en `localStorage` (clave `tema`). Código: [`packages/app-web/src/components/ThemeToggle.tsx`](../../../packages/app-web/src/components/ThemeToggle.tsx).

**Cuándo usarlo**: una sola vez, al final del encabezado (`ml-auto`). Sin elección guardada, la app parte en modo claro.

**Qué aporta quien lo usa**: nada; no recibe props. Requiere que el layout inyecte `THEME_SCRIPT` en `<head>` para aplicar el tema guardado antes de pintar.

**Forma**: 36px (`size-9`), `rounded-full`, borde `border-texto/15`, ícono `lucide-react` de 16px: luna en modo claro, sol en oscuro. Hover `bg-superficie`. Foco visible con contorno de 2px en `lw-teal`, separado 2px.

**Accesibilidad**: `aria-label` y `title` dicen la acción ("Cambiar a modo oscuro" / "Cambiar a modo claro"); el ícono lleva `aria-hidden`.
