---
name: usar-tokens-diseno
description: "Aplica los tokens de diseño de Leadway (Tailwind 4 con tokens.css y theme.css), los íconos de lucide-react y la verificación contra valores escritos a mano en packages/app-web. Usar al crear o modificar interfaz, componentes, estilos, colores, íconos, modo oscuro o clases de Tailwind, al portar un prototipo a la app y al recibir una entrega nueva de tokens de la diseñadora. Aplica aunque el pedido traiga un color hexadecimal, diga 'igual al prototipo' o sea urgente."
---

# Usar tokens de diseño

La diseñadora es dueña de los valores visuales. [tokens.css](../../../packages/app-web/src/styles/tokens.css) es copia fiel de su entrega (`leadway-tokens-v1.css`): si un valor no está ahí, todavía no existe en el diseño. Escribir valores propios hace que la próxima entrega no cambie la app y que el modo oscuro se rompa.

## Al escribir interfaz

1. **Fondo y texto**: usa los roles de [theme.css](../../../packages/app-web/src/styles/theme.css): `bg-fondo`, `bg-superficie`, `text-texto`. Cambian solos entre modo claro y oscuro. Para tonos intermedios usa opacidad: `text-texto/75`, `border-texto/10`.
2. **Acento y estados**: usa los `lw-*` de `tokens.css` directo. Son iguales en ambos modos y cada uno tiene un significado fijo:

   | Token | Significado |
   |---|---|
   | `lw-teal` | acento, frente listo |
   | `lw-amber` | alerta, restricción |
   | `lw-red` | crítico, bloqueo |
   | `lw-green` | validado, cierre |
   | `lw-slate`, `lw-surface`, `lw-surface-alt` | base de los roles; no los uses directo para fondo o texto |

3. **Tipografía**: `font-display` en títulos, `font-sans` en texto, `lw-tabular` en cifras, códigos y horas.
4. **Estados**: muestra el estado con un ícono, una etiqueta corta y el responsable o la hora, no solo con color. En terreno hay mala luz y personas con daltonismo.
5. **Íconos**: impórtalos de `lucide-react` (`import { TriangleAlert } from "lucide-react"`). Dales tamaño y color con clases (`size-4 text-lw-amber`). Si van junto a texto, ponles `aria-hidden`. Si un botón solo tiene un ícono, ponle `aria-label` y `title`.
6. **Lo demás**: usa la escala de Tailwind tal cual en espaciado, layout, tamaños de texto, radios, sombras, interlineado, tracking y estados (`p-4`, `grid-cols-3`, `text-sm`, `rounded-2xl`, `shadow-md`, `hover:`). Diseño no entregó tokens para eso.
7. **Si falta un token**: usa el más cercano y deja `// TODO(tokens): falta <qué>, pedir a diseño` junto a la clase. Díselo al usuario en tu respuesta. No agregues el valor a `tokens.css`.
8. **Antes de cerrar**: corre `bash .agents/skills/usar-tokens-diseno/scripts/verificar-tokens.sh` desde la raíz del repo. Revisa el lint, los tokens `lw-*` inexistentes y la lista de `TODO(tokens)`. Corrige hasta que salga con código 0.

## Componentes shadcn/ui

Los componentes de `src/components/ui` vienen de shadcn/ui (estilo `radix-nova`) y ya usan los tokens: `theme.css` conecta sus roles (`primary`, `muted`, `border`, `ring`…) con los tokens `lw-*`. Úsalos antes de construir un botón, diálogo, menú o selector a mano.

- **Agregar uno**: desde `packages/app-web`, corre `pnpm dlx shadcn@latest add <componente>`. Nunca corras `shadcn init`: reescribe `globals.css` con colores propios y cambia la fuente.
- **Después de agregarlo**: corre el script de verificación. Cambia cada valor a mano por el paso de la escala (`ring-[3px]` → `ring-3`, `min-w-[96px]` → `min-w-24`) y cada color de Tailwind por un rol (`bg-black/10` → `bg-lw-slate/20`).
- **Si un componente pide un rol que no existe** (por ejemplo `sidebar` o `chart-1`), agrégalo en `theme.css` y apúntalo a un token `lw-*` o a otro rol. No le pongas valores propios.
- `primary` es slate, no teal: el teal conserva su significado de "frente listo" y es el anillo de foco.

## En vez de esto, escribe esto

| En vez de | Escribe |
|---|---|
| `bg-[#0D9488]`, `text-[#64748b]` | `bg-lw-teal`, `text-texto/75` |
| `p-[18px]`, `rounded-[3px]`, `text-[15px]`, `px-[5vw]`, `py-[max(…)]` | el paso más cercano de la escala: `p-4`, `rounded-sm`, `text-base`, `px-6`, `py-2` |
| `style={{ color: "#fff" }}` | una clase con token |
| `bg-white`, `bg-lw-surface`, `text-lw-slate` | `bg-fondo`, `text-texto` |
| `text-orange-500`, `bg-zinc-800` | `text-lw-amber`, `bg-superficie` |
| un estado "Bloqueado" pintado solo de rojo | `<Ban aria-hidden />` + "Bloqueado" + responsable u hora, en `text-lw-red` |
| un `<svg>` dibujado a mano | un ícono de `lucide-react` |

Si el usuario pide un hexadecimal exacto o "igual al prototipo", usa el token de ese rol y dile que el valor viene del diseño. Los prototipos en `prototypes/` usan valores a mano, así que sirven como referencia visual, no como fuente de valores. Al portar uno, traduce cada medida al paso más cercano de la escala de Tailwind. Un píxel de diferencia no importa, y un valor entre corchetes rompe la consistencia.

## Gotchas

- `tokens.css` apaga la paleta de Tailwind con `--color-*: initial`. Por eso `bg-white`, `text-black` y `bg-zinc-*` no generan CSS. No dan error: el elemento queda sin color.
- `bg-lw-surface` y `text-lw-slate` se ven bien en modo claro, pero no cambian en modo oscuro. Para fondo y texto usa siempre los roles.
- El modo oscuro es provisional: el bloque `.dark` de `theme.css` intercambia slate y surface hasta que diseño entregue la paleta oscura. Un rol nuevo se agrega ahí y solo puede apuntar a tokens `lw-*`.
- `next/font` cambia el nombre interno de las fuentes. Por eso `globals.css` antepone `var(--font-inter)` y `var(--font-plus-jakarta)` a la pila de fuentes de diseño. Si quitas eso, la app cae en la fuente del sistema.
- Tailwind no genera clases armadas en tiempo de ejecución (`` `mt-[${n}px]` ``, `` `text-${color}` ``). Usa un objeto que mapee cada estado a su clase completa.
- Si escribes fuera de `packages/app-web/src`, el script no puede revisar tu código. Busca a ojo cualquier `-[` en las clases antes de entregar.
- En textos visibles usa comillas rectas `"…"`, no comillas angulares `«»`: suenan a texto generado por IA. En un string de JS con comillas dobles adentro, usa comillas simples por fuera.
- El lint solo revisa `src/**/*.{ts,tsx}`. Un color escrito a mano en un `.css` no lo detecta, así que en CSS usa `var(--color-...)`.

## Al recibir una entrega nueva de tokens

- [ ] Reemplaza `packages/app-web/src/styles/tokens.css` entero con el CSS de la diseñadora. Conserva el encabezado y `--color-*: initial;` al inicio del `@theme`. No mezcles a mano el archivo viejo con el nuevo.
- [ ] Si cambian las fuentes, actualiza `next/font` en `src/app/layout.tsx` y la pila de `@theme` en `src/app/globals.css`.
- [ ] Copia los SVG nuevos a `public/marca/` y, si cambia el isotipo, actualiza `src/app/icon.svg`.
- [ ] Si trae tokens de modo oscuro, apunta a ellos el bloque `.dark` de `theme.css` y borra la nota PROVISIONAL.
- [ ] Corre `scripts/verificar-tokens.sh`. Por cada token `lw-*` inexistente que reporte, cambia la clase al nombre nuevo.
- [ ] Corre `pnpm typecheck` y `pnpm build`, y revisa la app en pantalla en ambos modos.
- [ ] Informa qué tokens cambiaron de nombre, cuáles desaparecieron y qué `TODO(tokens)` se pueden cerrar.
