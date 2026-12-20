# Marca Leadway

Isotipo v1: tres barras horizontales y un corchete en `lw-teal` (`#0D9488`) que recibe la barra del medio. Los archivos están en [`packages/app-web/public/marca/`](../../packages/app-web/public/marca/); no se duplican aquí.

| Archivo | Barras | Uso |
|---|---|---|
| `leadway-isotipo-light-v1.svg` | `lw-slate` | Sobre fondos claros |
| `leadway-isotipo-dark-v1.svg` | `lw-surface` | Sobre fondos oscuros |
| `leadway-isotipo-mono-v1.svg` | `currentColor` | Una tinta; se tiñe insertado en línea con `text-texto` |

El favicon, [`src/app/icon.svg`](../../packages/app-web/src/app/icon.svg), cambia las barras según `prefers-color-scheme`.

**Firma**: isotipo a 28px seguido del nombre Leadway en Plus Jakarta Sans extrabold con tracking ajustado (`font-display text-lg font-extrabold tracking-tight`), separados 10px (`gap-2.5`). En la app se muestra la versión light en modo claro y la dark en oscuro.

**Banner del README** (v1, provisorio): isotipo, nombre y la línea "Agentes para la obra · Hack CChC 2026", con la franja inferior en `lw-teal`. El README principal elige la versión según el tema de GitHub. El texto está convertido a trazos porque GitHub no carga fuentes web en SVG. El nombre usa Inter Display ExtraBold porque Plus Jakarta Sans no estaba disponible. Se rehace cuando exista el logotipo.

| Archivo | Fondo | Uso |
|---|---|---|
| [`leadway-banner-light-v1.svg`](leadway-banner-light-v1.svg) | `lw-surface` | README, tema claro |
| [`leadway-banner-dark-v1.svg`](leadway-banner-dark-v1.svg) | `lw-slate` | README, tema oscuro |

**Pendiente de diseño**: logotipo con nombre, área de resguardo y tamaño mínimo no están definidos en el repositorio.
