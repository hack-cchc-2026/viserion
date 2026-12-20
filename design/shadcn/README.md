# shadcn/ui en Leadway · v2

Los componentes de Leadway parten de shadcn/ui (estilo new-york, Tailwind 4, íconos `lucide-react`). shadcn se tematiza con variables CSS: aquí se apuntan a los roles de `theme.css` y a los tokens `lw-*`, así que no se agrega ningún color nuevo.

**Estado**: shadcn está instalado en `packages/app-web` (estilo `radix-nova`). El mapeo de abajo está aplicado directo en `theme.css`, con los roles en su valor claro para ambos modos, y `badge.tsx` ya tiene las variantes `success` y `warning`. `tema-shadcn.css` no se importa: sirve de referencia hasta que se apruebe el modo oscuro v2.

## Mapeo de variables

| Variable shadcn | Apunta a | Uso |
|---|---|---|
| `background` / `foreground` | `fondo` / `texto` | Página y texto |
| `card`, `secondary`, `muted`, `accent` | `superficie` | Tarjetas, hover, listas de pestañas |
| `muted-foreground` | `texto` al 75 % | Texto secundario |
| `primary` / `primary-foreground` | `texto` / `fondo` | Botón principal, contadores |
| `destructive` | `estado-critico` | Faltante, rechazar, errores |
| `success` (nueva) | `estado-ok` | Cubierta, validado |
| `warning` (nueva) | `estado-alerta` | En riesgo, restricción, pausa |
| `destructive-foreground`, `success-foreground`, `warning-foreground` (nuevas) | `sobre-estado` | Texto sobre esos colores |
| `border` / `input` | `texto` al 10 % / 15 % | Bordes y campos |
| `ring` | `acento` | Foco |

`primary` no es `lw-teal`: como fondo de un botón con texto de 14px da 3,6:1, bajo el 4,5:1 mínimo. `acento` queda para el foco, íconos y texto desde 24px en claro (en oscuro sirve como texto: 9,6:1).

El CSS listo está en [tema-shadcn.css](tema-shadcn.css); necesita los roles de [../tokens/tema-oscuro-v2.css](../tokens/tema-oscuro-v2.css).

## Instalación (la hace el equipo de desarrollo)

Desde `packages/app-web`:

```sh
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add button badge card table tabs input label field textarea alert alert-dialog sonner progress item empty separator
```

Después:

1. Revisar el diff de `globals.css` que deja `init`: no debe tocar `tokens.css` ni `theme.css`, ni quitar `--color-*: initial`. Si agrega su propio bloque `:root` con colores neutros, reemplazarlo por `tema-shadcn.css`.
2. Importar `tema-shadcn.css` después de `theme.css`.
3. Agregar a `components/ui/badge.tsx` las variantes `success` (`bg-success text-success-foreground`) y `warning` (`bg-warning text-warning-foreground`), y en `button.tsx` y `badge.tsx` cambiar `text-white` de `destructive` por `text-destructive-foreground`: en oscuro el rojo es claro y el texto blanco no se leería.
4. Correr `scripts/verificar-tokens.sh` de la skill `usar-tokens-diseno`, `pnpm typecheck` y `pnpm build`, y revisar ambos modos.

Instalar dependencias requiere autorización del equipo (AGENTS.md).

## Qué componente de shadcn usa cada uno

| Componente Leadway | Base shadcn |
|---|---|
| Boton | Button |
| ChipSugerencia | Button outline sm, `rounded-full border-dashed` |
| EstadoPartida | Badge (+ `success`, `warning`) |
| FilaPartida | Table + Badge |
| TarjetaCuenta | Card + Table + Badge |
| ListaControles | Lista propia en CardContent |
| Propuesta | Card + Badge + Button + AlertDialog + Textarea |
| ParteDiario | Card + Progress + Table |
| MensajeChat | Propio (shadcn no trae chat) |
| ItemConversacion | Item + Badge |
| Pestanas | Tabs |
| Aviso | Sonner (temporal) o Alert (fijo) |
| EstadoAgente | Card + Badge + Button |
| EventoHistorial | Lista propia + Badge + Separator |
| CampoTexto | Field + Input |
| FormularioLogin | Card + Field + Input + Button + Alert |
| SesionActiva | Encabezado propio + Button outline |
| AccesoDenegado, EstadoVacio | Empty |
| ThemeToggle, AppVersion | Ya existen; ThemeToggle puede pasar a Button outline icon |

Las guías de cada componente están en [../ds/componentes/](../ds/componentes/).
