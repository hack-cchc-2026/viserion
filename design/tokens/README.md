# Tokens de Leadway

[tokens.json](tokens.json) reúne los tokens de `packages/app-web` en un solo archivo legible por herramientas: colores por tema (`light`, `dark`), familias y estilos tipográficos, espaciado y radios. El campo `meta` registra de qué archivos y commit salió.

- **Colores `lw-*`**: copia exacta de `src/styles/tokens.css` (entrega de diseño v1).
- **Roles `fondo`, `superficie`, `texto`**: de `src/styles/theme.css`.
- **Modo oscuro · propuesta v2**: `superficie` oscura `#1e293b` y roles nuevos `acento`, `estado-ok`, `estado-alerta`, `estado-critico` y `sobre-estado`, que en oscuro toman el paso 400 de la familia de cada color. El CSS para reemplazar `theme.css` está en [tema-oscuro-v2.css](tema-oscuro-v2.css). Aún no está en la app.
- **Tipografía, espaciado y radios**: diseño no entregó tokens. Son los pasos de Tailwind 4 que usa `src/app/page.tsx`, y cada uno lo dice en su `usage`.

Este archivo no lo lee la app. Si cambia `tokens.css` o `theme.css`, hay que regenerarlo.
