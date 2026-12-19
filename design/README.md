# Diseño de Leadway

Documentación de diseño de Leadway: tokens, design system y marca.

| Carpeta | Contenido |
|---|---|
| [tokens/](tokens/) | Tokens en JSON (color por tema, tipografía, espaciado, radios), derivados del código. |
| [ds/](ds/) | Design system: principios, uso del color, tipografía, espaciado, iconografía y guías de 21 componentes. |
| [pantallas/](pantallas/) | Pantallas diseñadas, con sus estados y decisiones: login (móvil y web), chat, bandeja de notificaciones y administración desktop. |
| [shadcn/](shadcn/) | Cómo los componentes parten de shadcn/ui: mapeo de variables a tokens, CSS listo e instalación. |
| [marca/](marca/) | Isotipo y reglas de uso de la marca. |

**Fuente de verdad.** Los valores visuales viven en [`packages/app-web/src/styles/tokens.css`](../packages/app-web/src/styles/tokens.css), copia fiel de la entrega de la diseñadora, y en [`theme.css`](../packages/app-web/src/styles/theme.css). Esta carpeta documenta esos valores y no los reemplaza: si difieren, manda `tokens.css` y esta carpeta se corrige. Para escribir interfaz, aplica la skill [usar-tokens-diseno](../.agents/skills/usar-tokens-diseno/SKILL.md).

La versión navegable del design system está en Claude (artefacto "Leadway", privado de Valentina Troncoso hasta que lo comparta).
