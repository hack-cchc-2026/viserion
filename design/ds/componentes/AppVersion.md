# AppVersion

Texto pequeño con la versión publicada de la app, tomada de `APP_VERSION` o "dev" si no existe.

**Base shadcn**: ninguna; es texto.

**Estado**: existe en `packages/app-web/src/components/admin/AppVersion.tsx`.

**Cuándo usarlo**: en el pie, una vez por página.

**Forma**: `text-texto/60`, `lw-tabular`, con `title="Versión publicada"`. Se carga sin bloquear la página (`Suspense`).

**Decisión a validar con diseño**: `text-texto/60` es la única opacidad que no está en la guía de tokens, que usa `/75` para texto secundario.
