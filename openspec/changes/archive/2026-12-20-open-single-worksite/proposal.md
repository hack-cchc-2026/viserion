# Proposal

## Why

Hoy cada sesión tiene una sola obra autorizada, pero después de iniciar sesión todos pasan por "Selecciona una obra" y deben pulsar "Abrir obra". Es un paso sin decisión real que alarga la demo. El usuario pidió entrar directo cuando hay una sola obra y mostrar el selector solo cuando hay más de una.

Evidencia: `/obras` consulta la obra de `account.workId`, y cada `DemoAccount` tiene un único `workId` en [schema.prisma](../../../packages/db/prisma/schema.prisma). Hoy siempre hay a lo más una obra autorizada.

## What Changes

- Si la sesión tiene exactamente una obra autorizada y disponible, `/obras` abre directo el panel de esa obra.
- Si tiene dos o más, se muestra el selector como hoy.
- Si no tiene ninguna disponible, se muestra el estado vacío actual.
- Con una sola obra, el panel no muestra "Volver a obras", porque ese botón llevaría de vuelta al mismo panel.
- Administración (Ana) tiene permiso para el chat, pero no tenía cómo llegar. El panel le muestra "Abrir historial y controles" y "Abrir chat", y el encabezado de `/admin` y de `/chat` enlaza la otra vista. En el chat, en pantallas chicas, el encabezado de Ana muestra solo el ícono de Leadway para que quepan sus botones.
- Fuera de alcance: dar a una cuenta acceso a varias obras. El modelo actual tiene un solo `workId` por cuenta; el selector queda listo para cuando exista más de una.

## Capabilities

### New Capabilities

- (ninguna)

### Modified Capabilities

- `case-zero-backoffice`: el requisito "Selección de obra" deja de exigir una selección explícita cuando hay una sola obra autorizada, y "Entrada y navegación" da a administración acceso al chat.

## Impact

- `packages/app-web/src/app/obras/page.tsx` y `packages/app-web/src/app/obras/[workId]/page.tsx`.
- Encabezados de `/admin` y `/chat` (`HeaderLink` y `SessionHeader`). Los permisos no cambian: `/chat` y su API ya aceptaban a administración.
- Sin cambios en `schema.prisma` ni en `v1.1.schemas.ts`.
- La validación de la obra en el servidor no cambia: `/obras/[workId]` sigue rechazando una obra ajena.
