---
name: construir-pantalla
description: "Construye o modifica una pantalla de packages/app-web con el patrón de Leadway: protección por sesión y cargo desde lib/auth, contratos Zod, lib/api con datos de prueba aislados, hooks de React Query, Zustand solo para estado de pantalla y piezas en _components. Usar al crear una ruta nueva (por ejemplo /admin), al agregar datos, acciones o protección a una pantalla existente, al conectar una pantalla con el backend y al revisar si una pantalla sigue el patrón. Aplica aunque el pedido sea solo 'agrega un botón que llame a la API' o 'muestra esta tabla'."
---

# Construir pantalla

El chat del caso cero y el login fijaron un solo patrón. Seguirlo evita tres fallas que ya ocurrieron: una pantalla abierta sin sesión, datos de la sesión anterior visibles después de cerrar sesión, y la interfaz atada a datos escritos a mano que después nadie sabe conectar con el backend.

Esta skill ordena el código. Para los valores visuales aplica `usar-tokens-diseno`, y antes de dar la pantalla por terminada aplica `verificar-interfaz`.

## Capas

```
packages/app-web/src/
  app/
    <ruta>/page.tsx              protege con RoleGate o requireSession y arma la pantalla
    <ruta>/_components/          piezas de esa pantalla y su traductor de datos a vista
    api/                         rutas del servidor (backend)
    providers.tsx                React Query para toda la app
  components/
    access/                      RoleGate, SignOutButton, SessionHeader, AccessDenied
    <dominio>/                   piezas reutilizables sin datos (conversation, status, work-items...)
    ui/                          shadcn/ui; ver usar-tokens-diseno
  lib/
    auth/                        session, guards, api-guards, actions, paths, session-context
    contracts/                   esquemas Zod
    api/                         http, routes, query-keys, una función por recurso, mock/
    format/                      fechas y textos para mostrar
  hooks/                         React Query por recurso
  stores/                        Zustand por pantalla
```

Los datos van siempre en una dirección: pantalla → hook → `lib/api` → `/api` → servidor.

## Dónde va cada cosa

| Qué | Dónde | Regla |
|---|---|---|
| Sesión, cargo y protección | `lib/auth/` | Única fuente. Nunca leer la cookie ni llamar a `getDemoSessionAccount` fuera de aquí |
| Pantalla de cargo a la que llega cada persona | `lib/auth/paths.ts`, `homePathFor` | Una línea por cargo nuevo |
| Forma de los datos | `lib/contracts/*.schemas.ts` | Esquema Zod y tipo con `z.infer`. No escribir interfaces que lo repitan |
| Rutas de la API que consume la interfaz | `lib/api/routes.ts` | Lista acordada con backend |
| Pedir datos | `lib/api/<recurso>.ts` con `request()` de `lib/api/http.ts` | Toda respuesta pasa por Zod |
| Datos de prueba | `lib/api/mock/` | Solo detrás de `NEXT_PUBLIC_API_MOCKS` |
| Datos del servidor | `hooks/use-<recurso>.ts` (React Query) | Claves de `lib/api/query-keys.ts` con el `actorId` |
| Estado de pantalla (pestaña, filtro, panel) | `stores/<pantalla>-ui-store.ts` (Zustand) | Nunca datos del servidor |
| Lo que debe sobrevivir a recargar o compartirse | Parámetros de la URL | Por ejemplo `?aviso=` |
| Piezas propias de una pantalla | `app/<ruta>/_components/` | Nombres como componente: `InboxPanel.tsx` |
| Traducir datos del contrato a lo que muestra un componente | `app/<ruta>/_components/<algo>-view.ts` | Funciones puras, sin React. Por ejemplo `conversation-view.ts`. Solo presentación: el cálculo de negocio lo entrega el servidor |
| Fechas, horas, plurales y listas en texto | `lib/format/` | Zona horaria `America/Santiago`. No formatear fechas dentro de un componente |
| Piezas reutilizables sin datos | `components/<dominio>/` | Reciben todo por props; no piden datos ni usan stores |
| Componentes base (botón, diálogo, pestañas) | `components/ui/` | Vienen de shadcn/ui. Agregar con la CLI, según `usar-tokens-diseno` |
| Rutas `/api` | `app/api/` | Son de backend. Protegen con `lib/auth/api-guards.ts` |

## Pasos

1. **Contrato.** Busca el esquema en `lib/contracts`. Si no existe, propónlo como esquema Zod y acuérdalo con backend antes de conectar. No inventes campos que el servidor no entrega; si la interfaz necesita un texto calculado, pídelo en el contrato.
2. **Ruta de la API.** Agrégala a `lib/api/routes.ts` y crea la función en `lib/api/<recurso>.ts`. Valida el cuerpo que envías con el mismo esquema.
3. **Datos de prueba.** Agrega el caso en `lib/api/mock/index.ts`, a partir de los JSON de `packages/db/src/contracts/mocks/`. Responde errores con `{ ok: false, error }` y el estado HTTP que daría el servidor. Cuando backend publique la ruta, borra ese caso.
4. **Hook.** Lee el `actorId` con `useSessionViewer()` y úsalo en la clave de la consulta. Después de cada acción, invalida las consultas afectadas en `onSettled`. No muestres el resultado de una acción antes de que el servidor la confirme.
5. **Store**, solo si hay estado de pantalla compartido entre piezas. Créalo con `createStore` dentro de un provider con `key={viewer.actorId}`, no como variable global.
6. **Página.** `page.tsx` solo protege y arma la pantalla:

   ```tsx
   export default function AdminPage() {
     return (
       <Suspense>
         <RoleGate roles={["admin"]}>
           <AdminScreen />
         </RoleGate>
       </Suspense>
     );
   }
   ```

   Si la página solo muestra datos y los lee en el servidor, usa `const account = await requireSession()` en un componente hijo dentro de `<Suspense>`, y revisa el cargo ahí mismo.
7. **Pantalla.** En `_components/`, con carga, error con "Reintentar", vacío y el aviso de datos de prueba cuando `API_MOCKS_ENABLED` está activo. Usa `SessionHeader` con `SignOutButton`.
8. **Navegación.** Si es la pantalla principal de un cargo, agrégala en `homePathFor`. Si se llega desde otra pantalla, agrega el enlace.
9. **Cierre.** Corre `pnpm typecheck` y `pnpm lint` en `packages/app-web` y `verificar-tokens.sh`. Aplica `verificar-interfaz` con sesión real del cargo y prueba también: sin sesión (debe ir a iniciar sesión), con otro cargo (debe ver "No tienes acceso") y cerrar sesión (no debe quedar nada de la pantalla). Actualiza `docs/coding-and-architecture-rules.md` si cambias una regla.

## `NEXT_PUBLIC_API_MOCKS`

| | `true` | `false` o sin definir |
|---|---|---|
| `next dev` | Datos de `lib/api/mock`, con aviso visible. Se reinician al recargar | Rutas reales de `/api` |
| Producción | Se ignora | Rutas reales de `/api` |
| Sesión y cargo | Siempre con el login real | Siempre con el login real |

Con la variable apagada, una ruta que backend todavía no publica muestra "Esta función todavía no está disponible en el servidor". Es correcto: no lo tapes con datos escritos en la pantalla.

## Gotchas

- **La sesión se revisa en la página o en la ruta `/api`, nunca solo en un layout.** El layout no se vuelve a ejecutar al navegar entre páginas hermanas, según la guía de autenticación de Next 16 (`node_modules/next/dist/docs/app/guides/authentication.md`).
- **`RoleGate` no protege los datos.** Protege la pantalla. Cada ruta `/api` y cada acción del servidor debe revisar la sesión por su cuenta.
- **Cerrar sesión recarga la página completa.** Next 16 guarda en memoria las pantallas visitadas. Con una navegación normal, la pantalla de la persona anterior queda oculta en el navegador. Usa siempre `SignOutButton`.
- **`forbidden()` y `unauthorized()` son experimentales** en Next 16. Para acceso denegado usa `RoleGate`, que muestra `AccessDenied`.
- **`cookies()` o `searchParams` fuera de `<Suspense>`** marcan la ruta como bloqueante. `RoleGate` y `requireSession()` van dentro de `<Suspense>`.
- **Los archivos de `lib/auth` que tocan la sesión llevan `import "server-only"`.** El navegador recibe solo `SessionViewer` (actor, cargo, obra y nombres), nunca el identificador de sesión.
- **Un componente de `components/` que necesita datos** es señal de que la pieza va en `_components/` de la pantalla, o de que debe recibirlos por props.
- **Los datos de prueba no van en la pantalla.** Si un componente importa `casoCeroMocks` o JSON de mocks, está mal ubicado: muévelo a `lib/api/mock`.

## Revisar una pantalla existente

Recorre la tabla "Dónde va cada cosa" y los pasos 6 a 9. Informa cada desvío con su archivo y la corrección, y distingue lo que comprobaste en el navegador de lo que solo leíste en el código.
