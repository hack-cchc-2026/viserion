# Leadway

Leadway es un agente que vigila las partidas de una obra y coordina desviaciones con sus responsables. Cada mañana revisa si el material de cada partida llega a tiempo; si algo falla, pregunta al proveedor, calcula qué falta y propone otro trabajo. El jefe de terreno decide.

Este design system se arma desde el paquete `packages/app-web` (commit `9af7401`): Next.js 16 con Tailwind 4 configurado en CSS. Los valores de color son la entrega de diseño `leadway-tokens-v1.css`, copiada tal cual en `src/styles/tokens.css`.

## Principios

- **La diseñadora es dueña de los valores.** Si un valor no está en `lw-*`, todavía no existe en el diseño. No se agregan colores a mano: falta un token, se usa el más cercano y se pide a diseño.
- **No depender solo del color.** En terreno hay mala luz y personas con daltonismo. Todo estado combina un ícono geométrico, una etiqueta corta y el responsable o la hora.
- **Cifras legibles.** Métricas, códigos y horas van siempre con números tabulares (utilidad `lw-tabular`, `font-variant-numeric: tabular-nums`).
- **Lenguaje directo.** Frases cortas, en tuteo, que nombran a la persona que decide ("El jefe de terreno aprueba y el subcontratista confirma."). Comillas rectas, nunca angulares.

## Color

Dos capas:

| Capa | Tokens | Uso |
|---|---|---|
| Roles (cambian con el modo) | `fondo`, `superficie`, `texto` | Siempre para fondo y texto: `bg-fondo`, `bg-superficie`, `text-texto`. Tonos intermedios con opacidad: `text-texto/75` para texto secundario, `border-texto/10` para bordes. |
| Paleta de diseño (igual en ambos modos) | `lw-teal`, `lw-amber`, `lw-red`, `lw-green` | Acento y estados, cada uno con significado fijo. |
| Base de los roles | `lw-slate`, `lw-surface`, `lw-surface-alt` | No se usan directo: en modo oscuro no cambian. |

| Token | Significado |
|---|---|
| `lw-teal` | Acento, frente listo |
| `lw-amber` | Alerta, restricción |
| `lw-red` | Crítico, bloqueo |
| `lw-green` | Validado, cierre |

**Modo oscuro provisional.** Diseño entregó solo la paleta clara. El modo oscuro intercambia `lw-slate` y `lw-surface`, igual que el isotipo dark, hasta que lleguen tokens oscuros. Por eso `lw-red` queda en 2,8:1 sobre el fondo oscuro, bajo el mínimo incluso para íconos, y `lw-amber` y `lw-green` en 3,6:1 (solo texto grande o íconos). `lw-teal` como texto pide 24px o más en modo claro (3,6:1 sobre `lw-surface`).

Tailwind tiene su paleta apagada (`--color-*: initial`): `bg-white`, `text-black` o `bg-zinc-*` no generan CSS y el elemento queda sin color.

## Tipografía

- **Display**: Plus Jakarta Sans (respaldo Inter Tight) para títulos, rótulos y el nombre de la marca, en 700–800 con tracking ajustado.
- **Sans**: Inter (respaldo IBM Plex Sans) para todo el texto.
- Ambas se cargan desde Google Fonts con `next/font`; el repositorio no tiene archivos de fuente.

Diseño no entregó escala tipográfica. Los estilos de la sección Tipografía son los que usa la portada de la app con la escala de Tailwind (`text-6xl`, `text-2xl`, `text-lg`, `text-sm`).

## Espaciado y radios

Diseño no entregó tokens de espaciado ni radios: la app usa la escala de Tailwind 4 tal cual (`p-4`, `gap-6`, `rounded-2xl`). Los tokens `space-*` y `radius-*` registran los pasos que usa el código hoy. No se escriben valores entre corchetes (`p-[18px]`): se usa el paso más cercano.

## Marca y tokens

La guía del isotipo está en [../marca/README.md](../marca/README.md). Los tokens en formato JSON están en [../tokens/](../tokens/).

## Iconografía

Íconos de `lucide-react`, con tamaño y color por clase (`size-4 text-lw-amber`). Junto a texto llevan `aria-hidden`; un botón con solo ícono lleva `aria-label` y `title`. No se dibujan SVG a mano.

## Componentes

Componentes v1, agrupados por uso. Los marcados "existe en el código" están en `packages/app-web/src/components`; el resto son propuestas de diseño escritas a partir de OpenSpec, el caso cero y los prototipos, sin implementar todavía.

- **Acciones**: Boton, ChipSugerencia, ThemeToggle (existe en el código).
- **Estado**: EstadoPartida, Aviso, EstadoVacio.
- **Partidas y propuestas**: FilaPartida, TarjetaCuenta, ListaControles, Propuesta, ParteDiario.
- **Conversación**: MensajeChat, ItemConversacion, Pestanas.
- **Administración**: EstadoAgente, EventoHistorial, AppVersion (existe en el código).
- **Acceso**: FormularioLogin, CampoTexto, SesionActiva, AccesoDenegado.

Todos parten de **shadcn/ui** (estilo new-york, Tailwind 4): cada guía dice qué componente de shadcn usa, y [../shadcn/](../shadcn/) explica cómo sus variables apuntan a los tokens de Leadway. Las guías están en [componentes/](componentes/); las vistas previas, en el design system navegable.

**Pendiente de diseño, detectado al armar los componentes**
- Falta un token de texto sobre color lleno. Las etiquetas de estado y el botón de peligro usan `lw-surface` fijo.
- `lw-teal` no sirve de fondo de botón con texto de 14px (3,6:1). El `primary` de shadcn apunta al rol `texto`.
- Radios: se usa el `--radius` por defecto de shadcn (0.625rem) hasta que diseño defina los suyos.
- Colores de estado para modo oscuro: `lw-red` da 2,8:1 sobre el fondo oscuro.
- Los prototipos usaban amarillo `#ffe600` como acento; no es un token y no se trajo.

## Qué no está en este documento

- **Variables**: el `superficie` oscuro está escrito en el código como `color-mix(in oklab, lw-surface 6%, lw-slate)`; aquí va su resultado calculado, `#1a2235`. Las pilas de fuentes de `globals.css` que anteponen `var(--font-inter)` y `var(--font-plus-jakarta)` (nombres internos de `next/font`) no se traen; se conservan las pilas de diseño.
- **Fuentes**: sin archivos en el repositorio (Google Fonts vía `next/font`).
- **Componentes**: solo guías; las vistas previas están en el design system navegable. shadcn aún no está instalado.
- `leadway-tokens-v2.css` dentro de `.agents/skills/usar-tokens-diseno/evals/` es un archivo de prueba, no una entrega: no se usa.
