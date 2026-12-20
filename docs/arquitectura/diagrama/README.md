# Arquitectura de Leadway

Solo Leadway. Una fuente, dos vistas que siempre dicen lo mismo.

| Archivo | Qué es | ¿Se edita? |
|---|---|---|
| [reagenda.json](reagenda.json) | Fuente única: cajas, flechas, límites y tarjetas (formato archify). | Sí |
| [reagenda.md](reagenda.md) | Diagrama Mermaid y tablas para leer y conversar con la IA. | No: se genera |
| [../prototypes/arquitecturas/reagenda.html](../../../prototypes/arquitecturas/reagenda.html) y `reagenda.svg.js` | Diagrama interactivo que usa [arquitectura.html](../../../prototypes/arquitectura.html). | No: se genera |
| [sincronizar.mjs](sincronizar.mjs) | Genera las vistas y comprueba que coincidan. | No |

## Cambiar la arquitectura

1. Edita `reagenda.json`. Cada flecha empieza con el número de su paso del caso (`"3 70 de 120"`).
2. Corre `node docs/arquitectura/diagrama/sincronizar.mjs`. Regenera `reagenda.md`.
   Para regenerar también el HTML: `ARCHIFY=<ruta a archify.mjs> node docs/arquitectura/diagrama/sincronizar.mjs`.
3. Antes de hacer commit: `node docs/arquitectura/diagrama/sincronizar.mjs --check`. Falla si el Mermaid o el HTML no reflejan el JSON y dice qué flecha o caja difiere.

Si cambias un paso, revisa también `steps` de Leadway en [arquitectura.html](../../../prototypes/arquitectura.html).

## Para asistentes de IA

Lee `reagenda.md` para entender la arquitectura. Para cambiarla, edita solo `reagenda.json` y corre el script; nunca edites a mano `reagenda.md`, `reagenda.html` ni `reagenda.svg.js`. Archify no está en el repositorio: pide autorización antes de instalarlo o ejecutarlo.
