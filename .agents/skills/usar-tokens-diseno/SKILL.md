---
name: usar-tokens-diseno
description: "Usar al crear o modificar interfaz, componentes, estilos o clases de Tailwind en packages/app-web, al portar un prototipo a la app y al recibir una entrega nueva de tokens de diseño. Aplica aunque el pedido diga 'igual al prototipo', dé un color hexadecimal o sea urgente."
---

# Usar tokens de diseño

Todo color, tipografía, radio, sombra y medida visual de la app sale de [tokens.css](../../../packages/app-web/src/styles/tokens.css). Ese archivo lo entrega la diseñadora. Si un valor no está ahí, todavía no existe en el diseño.

## Al escribir interfaz

1. Abre `packages/app-web/src/styles/tokens.css` y busca el token que corresponde. Cada `--color-x` crea `bg-x`, `text-x`, `border-x`. Cada `--radius-x` crea `rounded-x`, y lo mismo pasa con `--font-*`, `--leading-*`, `--tracking-*` y `--shadow-*`.
2. Escribe las clases con el nombre del token: `bg-superficie text-texto border-borde rounded-tarjeta`.
3. Las clases de Tailwind que no son de marca sirven tal cual: espaciado (`p-4`, `gap-2`), layout (`flex`, `grid-cols-3`), tamaños de texto (`text-sm`) y estados (`hover:`, `disabled:`). Las de color con paleta por defecto (`bg-zinc-800`, `text-red-500`) no existen: la paleta está apagada.
4. Si falta un token, no lo inventes. Usa el token más cercano que ya existe y deja `// TODO(tokens): falta <qué>, pedir a diseño` junto a la clase. Avísale al usuario en tu respuesta.
5. Corre `./node_modules/.bin/eslint src` en `packages/app-web` antes de cerrar. La regla `no-restricted-syntax` rechaza valores escritos a mano.

## Prohibido

| No escribas | Escribe |
|---|---|
| `bg-[#ffe600]`, `text-[#a3a3a3]` | `bg-acento`, `text-texto-secundario` |
| `p-[18px]`, `rounded-[3px]`, `tracking-[0.12em]` | `p-4`, `rounded-marca`, `tracking-etiqueta` |
| `shadow-[0_8px_30px_rgba(0,0,0,.5)]` | `shadow-<token>`, o TODO si no existe |
| `style={{ color: "#fff" }}` | una clase con token |
| `bg-zinc-800`, `text-red-500` | `bg-superficie-alta`, `text-error` |
| colores o medidas en un `.css` fuera de `tokens.css` | `var(--color-x)` del token |

## Excusas que no sirven

| Excusa | Realidad |
|---|---|
| "El usuario pidió el color exacto #xxxxxx" | Busca el token con ese valor. Si no existe, usa el más cercano y deja el TODO. |
| "Tiene que verse igual al prototipo" | Los prototipos usan valores a mano; son referencia visual, no fuente de valores. |
| "Es urgente, después se migra" | Escribir con token toma lo mismo. Migrar después cuesta el doble. |
| "Es un solo valor" | Un valor suelto rompe el cambio de tema cuando llegue la entrega oficial. |
| "Agrego el token a tokens.css yo mismo" | Ese archivo es de la diseñadora. Solo se reemplaza con su entrega. |

## Al recibir una entrega nueva de tokens

1. Reemplaza `packages/app-web/src/styles/tokens.css` entero con el archivo de la diseñadora. Conserva solo `--color-*: initial;` al inicio del `@theme`, si ella no lo trae.
2. Busca clases que usen tokens que ya no existen: `grep -rhoE "(bg|text|border|rounded|shadow|font|leading|tracking)-[a-z-]+" packages/app-web/src | sort -u` y compáralas con los nombres nuevos.
3. Corre lint, `pnpm typecheck` y `pnpm build`. Revisa la app en pantalla.
4. Informa qué tokens cambiaron de nombre, cuáles desaparecieron y qué `TODO(tokens)` se pueden cerrar.
