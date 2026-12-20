# Design

## Context

Después de iniciar sesión, `signIn` redirige a `/obras` (`WORKSITES_PATH`). Esa página es un componente de servidor que exige sesión con `requireSession()` y listaba la obra de la cuenta para que la persona la eligiera. El panel `/obras/[workId]` compara `account.workId` con la obra pedida antes de leer datos.

Persistencia: cada `DemoAccount` tiene un único `workId` y la obra vive en `Work`, en [schema.prisma](../../../packages/db/prisma/schema.prisma). Una obra está "disponible" cuando `getCurrentWorksite` de `@reagenda/db/s0` devuelve su carga vigente. No hay contrato de intercambio en [v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) para esta navegación: los datos pasan del servidor a la página sin API.

## Goals / Non-Goals

**Goals:**

- Con una sola obra autorizada y disponible, llegar al panel sin pasos extra.
- Mantener el selector para cuando una sesión tenga dos o más obras.
- Dar a administración un camino visible al chat que ya podía usar.

**Non-Goals:**

- Dar a una cuenta acceso a varias obras: el modelo sigue con un `workId` por cuenta.
- Cambiar permisos o la validación de obra en el servidor.

## Decisions

1. **Una sola función lista las obras autorizadas y disponibles.** `listAuthorizedWorksites` en `lib/auth/worksites.ts` consulta `Work` con el `workId` de la sesión y deja solo las que tienen carga vigente. La usan `/obras` para decidir entre redirigir, mostrar el selector o el estado vacío, y el panel para saber si ofrece "Volver a obras". Está en `lib/auth` porque deriva de la sesión, y se memoriza por solicitud con `cache` de React. Alternativa descartada: redirigir desde `signIn` directo al panel. Duplicaría la regla y no cubriría a quien entra a `/obras` con la sesión abierta.
2. **Redirigir en el servidor, no en el cliente.** `/obras` llama a `redirect()` cuando hay exactamente una obra. Así no se pinta el selector ni hay un salto visible.
3. **Sin ciclos de redirección.** Si el panel no encuentra la obra o su carga, redirige a `/obras`. Como `/obras` solo cuenta obras con carga vigente, en ese caso no tiene una única obra a la cual volver y muestra el estado vacío. La obra ajena sigue respondiendo con acceso denegado, sin redirigir.
4. **Vistas por cargo declaradas en el panel.** Un mapa `ROLE_VIEWS` asigna a cada cargo sus accesos. Administración recibe "Abrir historial y controles" (`/admin`) y "Abrir chat" (`/chat`); los encabezados de ambas vistas enlazan la otra. Los permisos de `/chat` y su API no cambian: ya aceptaban a administración. En celular, el encabezado del chat de Ana muestra solo el ícono de Leadway para que quepan sus botones.

## Risks / Trade-offs

- [Cuando existan varias obras por cuenta, el selector vuelve a aparecer] → Es el comportamiento esperado; el selector se mantuvo y basta con cambiar la consulta de `listAuthorizedWorksites`.
- [Revisar si la obra está disponible agrega una lectura por solicitud] → Aceptado: hay una sola obra por cuenta y la lectura se memoriza dentro de la solicitud.
