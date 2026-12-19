---
name: verificar-interfaz
description: "Verifica en la app funcionando que una pantalla o componente de packages/app-web se vea y se use bien en celular y escritorio: sin scroll extraño de la página, objetivos táctiles de 44 px, nombres accesibles, estados del diseño, modo claro y oscuro, y textos correctos. Usar antes de dar por terminada cualquier interfaz, al revisar una pantalla que alguien dice que está lista, al hacerla responsive y cuando el usuario reporta que algo se ve mal. Complementa a usar-tokens-diseno, que revisa el código y no la pantalla."
---

# Verificar interfaz

`usar-tokens-diseno` revisa el código. Esta skill revisa la pantalla funcionando, porque una pantalla puede pasar el lint, el tipado y el build y aun así romperse. En el chat del caso cero pasó: tres textos ocultos para lectores de pantalla agrandaron la página y dejaron un espacio vacío bajo el campo de mensaje.

Una pantalla no está terminada hasta que el script de medición da `failing: 0` y revisaste las capturas.

## Pasos

1. **Código**: corre `bash .agents/skills/usar-tokens-diseno/scripts/verificar-tokens.sh`, y en `packages/app-web` corre `pnpm typecheck` y `pnpm lint`. Corrige antes de seguir.
2. **Servidor**: si ya hay uno en el puerto 4820, úsalo y no lo detengas: puede ser del usuario. Si no hay, levántalo con `pnpm dev` en `packages/app-web` y detenlo al terminar.
3. **Estados**: lista cada estado de la pantalla según su guía en `design/ds/componentes/` y su pantalla en `design/pantallas/`: vacío, cargando, error, vigente, vencido, sin permiso. Cada estado necesita una URL (por ejemplo `/chat?paso=2`). Si un componente todavía no está en ninguna pantalla, móntalo en una ruta temporal `src/app/verify-tmp/` y bórrala al terminar.
4. **Medición**: abre una pestaña de Chrome en cualquier página de la app y ejecuta con `javascript_tool` el contenido de [scripts/measure-screen.js](scripts/measure-screen.js), antecedido por la configuración:

   ```js
   globalThis.VERIFY_UI = { routes: ["/chat?paso=0", "/chat?paso=1"] };
   ```

   El script monta cada ruta en marcos de 320, 390, 768, 1024 y 1440 px y revisa:
   - que la página no tenga scroll vertical ni horizontal propio;
   - que los botones y campos midan al menos 44 px de alto;
   - que los botones y campos tengan nombre accesible y las imágenes, `alt`;
   - que no haya comillas angulares;
   - que cada `role="log"` muestre el último mensaje.

   Corrige hasta que dé `failing: 0`. Si un hallazgo es correcto según el diseño, explícalo en el reporte; no cambies el script para ocultarlo.
5. **Capturas**: de cada estado, toma una captura a 390 px y otra a 1440 px, en modo claro y oscuro. Para el oscuro, agrega la clase `dark` a `<html>` del marco o guarda `localStorage.tema = "dark"`. Compáralas con `design/pantallas/` y anota cada diferencia: o se corrige, o se registra como pendiente de diseño.
6. **Interacción**: prueba lo que la pantalla permite hacer: cambiar de pestaña, abrir y cerrar diálogos, enviar con Enter, botones deshabilitados cuando falta un dato. Revisa que no aparezca el indicador de errores de Next ("1 Issue") ni errores en la consola.
7. **Textos**: español neutral, comillas rectas y ningún texto que prometa algo que el sistema no hace. Si dudas, busca el comportamiento en `openspec/`.
8. **Reporte**: entrega una tabla por área (medición, capturas, interacción, textos) con la evidencia: rutas, anchos, número de casos y diferencias con el diseño. Di qué no pudiste verificar.

## Errores conocidos

- **Texto oculto dentro de un contenedor con scroll**: `sr-only` usa `position: absolute`. Si el contenedor con `overflow-y-auto` no tiene `relative`, el texto se ubica respecto de la página y la agranda. Pon `relative` al contenedor con scroll y al elemento que contiene el texto oculto, y `overflow-hidden` a la raíz de la pantalla de alto `h-dvh`.
- **La ventana de Chrome no se redimensiona** con `resize_window`. Para medir anchos usa marcos (`iframe`) del ancho exacto, como hace el script.
- **Pestañas de shadcn**: `data-horizontal:flex-col` gana a `lg:flex-row`. Usa `lg:data-horizontal:flex-row`. Para mostrar dos paneles a la vez en escritorio, usa `forceMount` en `TabsContent` y oculta el inactivo solo en celular (`data-[state=inactive]:hidden lg:data-[state=inactive]:flex`). El panel también necesita `flex` sin prefijo.
- **Las pestañas de Radix cambian con `mousedown`**, no con `click`. Al probarlas por script, despacha `mousedown`.
- **Funciones en componentes de servidor**: un botón con `onClick={() => …}` dentro de un componente sin `"use client"` hace fallar la página con "Event handlers cannot be passed to Client Component props". Marca el componente como cliente o pasa la función desde uno.
- **`searchParams` fuera de `Suspense`** en Next 16 marca la ruta como bloqueante. Lee los parámetros en un componente hijo envuelto en `<Suspense>`.
- **Íconos dentro de `Alert`**: shadcn los pinta con `text-current`. Para darles color de estado usa el modificador `!` (`text-estado-ok!`).
- **Pestañas por debajo de 44 px**: el diseño del chat las define así. El script no las mide; los demás botones sí.
