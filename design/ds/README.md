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
| Estados y acento (cambian con el modo, propuesta v2) | `acento`, `estado-ok`, `estado-alerta`, `estado-critico`, `sobre-estado` | Cada uno con significado fijo. Apuntan a los `lw-*` en claro y a tonos más claros en oscuro. |
| Paleta de la entrega | `lw-teal`, `lw-amber`, `lw-red`, `lw-green` | Base de los roles de estado; no se usan directo. |
| Base de los roles | `lw-slate`, `lw-surface`, `lw-surface-alt` | No se usan directo: en modo oscuro no cambian. |

| Token | Significado |
|---|---|
| `acento` (`lw-teal`) | Acento, frente listo |
| `estado-alerta` (`lw-amber`) | Alerta, restricción |
| `estado-critico` (`lw-red`) | Crítico, bloqueo |
| `estado-ok` (`lw-green`) | Validado, cierre |

**Modo oscuro · propuesta v2.** Diseño entregó solo la paleta clara, y en la v1 el oscuro intercambiaba `lw-slate` y `lw-surface` con los estados iguales que en claro: `lw-red` quedaba en 2,8:1 sobre el fondo y la superficie casi no se distinguía. La v2 agrega roles que cambian con el modo, sin tocar los `lw-*` de la entrega:

| Rol | Claro | Oscuro | Contraste en oscuro sobre fondo |
|---|---|---|---|
| `superficie` | `lw-surface-alt` | `#1e293b` (slate-800) | 1,2:1, se separa con borde |
| `acento` | `lw-teal` | `#2dd4bf` (teal-400) | 9,6:1 |
| `estado-ok` | `lw-green` | `#4ade80` (green-400) | 10,3:1 |
| `estado-alerta` | `lw-amber` | `#fbbf24` (amber-400) | 10,7:1 |
| `estado-critico` | `lw-red` | `#f87171` (red-400) | 6,5:1 |
| `sobre-estado` | `lw-surface` | `lw-slate` | texto sobre estado lleno: 6,5:1 o más |

Los tonos oscuros son el paso 400 de la misma familia de Tailwind de cada color de la entrega (`lw-teal` es teal-600; `lw-amber`, `lw-red` y `lw-green` son el paso 700). En la interfaz los estados y el acento se usan siempre por su rol, nunca por el `lw-*` directo.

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

Componentes v1, agrupados por uso. Cada grupo tiene su carpeta en `packages/app-web/src/components`, y cada guía su componente con nombre en inglés. Las filas sin componente son propuestas de diseño escritas a partir de OpenSpec, el caso cero y los prototipos, sin implementar todavía.

| Grupo | Carpeta | Guía de diseño | Componente en el código |
|---|---|---|---|
| Acciones | `actions/` | Boton | `ui/button` (shadcn) |
| | | ChipSugerencia | `actions/SuggestionChip` |
| | | ThemeToggle | `actions/ThemeToggle` |
| Estado | `status/` | EstadoPartida | `status/BlockStatusBadge` |
| | | Aviso | `status/Notice` |
| | | EstadoVacio | `status/EmptyState` |
| Partidas y propuestas | `work-items/` | FilaPartida | `work-items/WorkItemTable` |
| | | TarjetaCuenta | `work-items/ShortageCard` |
| | | ListaControles | `work-items/ControlList` |
| | | Propuesta | `work-items/ProposalCard` y `work-items/RejectProposalDialog` |
| | | ParteDiario | `work-items/DailyReportCard` |
| Conversación | `conversation/` | MensajeChat | `conversation/ChatMessage` |
| | | ItemConversacion | `conversation/ConversationItem` |
| | | Pestanas | `ui/tabs` (shadcn) |
| | | — | `conversation/ChatLog`, `conversation/MessageComposer` |
| Administración | `admin/` | EstadoAgente | `admin/AgentStatus` |
| | | EventoHistorial | `admin/HistoryTimeline` |
| | | AppVersion | `admin/AppVersion` |
| Acceso | `access/` | FormularioLogin, CampoTexto | — (en desarrollo, login) |
| | | AccesoDenegado | `access/AccessDenied` |
| | | SesionActiva | `access/SessionHeader` |

`ui/` es solo de shadcn. Las pantallas (por ejemplo, el chat de Carla) viven junto a su ruta en `src/app`, no en `components`.

Todos parten de **shadcn/ui** (estilo new-york, Tailwind 4): cada guía dice qué componente de shadcn usa, y [../shadcn/](../shadcn/) explica cómo sus variables apuntan a los tokens de Leadway. Las guías están en [componentes/](componentes/); las vistas previas, en el design system navegable.

**Pendiente de diseño, detectado al armar los componentes**
- Modo oscuro: la propuesta v2 (arriba) necesita la aprobación de diseño y luego el cambio en `theme.css`.
- `lw-teal` no sirve de fondo de botón con texto de 14px (3,6:1). El `primary` de shadcn apunta al rol `texto`.
- Radios: se usa el `--radius` por defecto de shadcn (0.625rem) hasta que diseño defina los suyos.
- Los prototipos usaban amarillo `#ffe600` como acento; no es un token y no se trajo.

## Qué no está en este documento

- **Variables**: el `superficie` oscuro del código es `color-mix(in oklab, lw-surface 6%, lw-slate)` (#1a2235); este documento ya describe la propuesta v2, `#1e293b`. Los roles `acento`, `estado-*` y `sobre-estado` todavía no existen en el código: la propuesta está en [../tokens/tema-oscuro-v2.css](../tokens/tema-oscuro-v2.css). Las pilas de fuentes de `globals.css` que anteponen `var(--font-inter)` y `var(--font-plus-jakarta)` (nombres internos de `next/font`) no se traen; se conservan las pilas de diseño.
- **Fuentes**: sin archivos en el repositorio (Google Fonts vía `next/font`).
- **Componentes**: solo guías; las vistas previas están en el design system navegable. shadcn aún no está instalado.
- `leadway-tokens-v2.css` dentro de `.agents/skills/usar-tokens-diseno/evals/` es un archivo de prueba, no una entrega: no se usa.
