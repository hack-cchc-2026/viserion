# Tokens de Leadway

[tokens.json](tokens.json) reúne los tokens de `packages/app-web` en un solo archivo legible por herramientas: colores por tema (`light`, `dark`), familias y estilos tipográficos, espaciado y radios. El campo `meta` registra de qué archivos y commit salió.

- **Colores `lw-*`**: copia exacta de `src/styles/tokens.css` (entrega de diseño v1).
- **Roles `fondo`, `superficie`, `texto`**: de `src/styles/tema.css`. El modo oscuro es provisional. El `superficie` oscuro está en el código como `color-mix(in oklab, lw-surface 6%, lw-slate)`; aquí va su resultado calculado, `#1a2235`.
- **Tipografía, espaciado y radios**: diseño no entregó tokens. Son los pasos de Tailwind 4 que usa `src/app/page.tsx`, y cada uno lo dice en su `usage`.

Este archivo no lo lee la app. Si cambia `tokens.css` o `tema.css`, hay que regenerarlo.
