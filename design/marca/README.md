# Marca Leadway

Isotipo v1: tres barras horizontales y un corchete en `lw-teal` (`#0D9488`) que recibe la barra del medio. Los archivos están en [`packages/app-web/public/marca/`](../../packages/app-web/public/marca/); no se duplican aquí.

| Archivo | Barras | Uso |
|---|---|---|
| `leadway-isotipo-light-v1.svg` | `lw-slate` | Sobre fondos claros |
| `leadway-isotipo-dark-v1.svg` | `lw-surface` | Sobre fondos oscuros |
| `leadway-isotipo-mono-v1.svg` | `currentColor` | Una tinta; se tiñe insertado en línea con `text-texto` |

El favicon, [`src/app/icon.svg`](../../packages/app-web/src/app/icon.svg), cambia las barras según `prefers-color-scheme`.

**Firma**: isotipo a 28px seguido del nombre Leadway en Plus Jakarta Sans extrabold con tracking ajustado (`font-display text-lg font-extrabold tracking-tight`), separados 10px (`gap-2.5`). En la app se muestra la versión light en modo claro y la dark en oscuro.

**Pendiente de diseño**: logotipo con nombre, área de resguardo y tamaño mínimo no están definidos en el repositorio.
