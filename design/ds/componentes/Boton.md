# Boton

Botón de acción en forma de píldora, en cinco variantes: primario, secundario, alternativo, peligro y hecho.

**Base shadcn**: `Button` (`variant`: default, outline, destructive, secondary; `size`: default, sm, icon).

**Estado**: propuesta de diseño v1, sin implementar en `packages/app-web`.

**Cuándo usarlo**
- **Primario** (`variant="default"`: `bg-primary`, que apunta al rol `texto`): la acción principal de una tarjeta, como "Aprobar". Una por tarjeta.
- **Secundario** (`variant="outline"`): acciones de igual peso, como "Corregir".
- **Alternativo** (`variant="outline"` con `border-dashed text-muted-foreground`): caminos menos frecuentes, como "Ver otras opciones".
- **Peligro** (`variant="destructive"`: `bg-destructive` = `lw-red`): acciones que cierran algo, como "Rechazar". Pide motivo antes de enviar.
- **Hecho** (`variant="secondary"`, deshabilitado): reemplaza al botón cuando la acción quedó registrada ("Aprobado"), con ícono `Check`.

**Qué aporta quien lo usa**: el texto (verbo corto), la variante, un ícono opcional de `lucide-react` a la izquierda y el estado `disabled` cuando el servidor no permite la acción.

**Forma**: la de shadcn (`h-9`, `px-4`, `rounded-md`, texto 14px medium, anillo de foco en `ring`, que apunta a `lw-teal`).

**Decisiones a validar con diseño**
- El primario no usa `lw-teal` de fondo: con texto claro da 3,6:1, bajo el 4,5:1 que pide el texto de 14px. Se usa el rol `texto` (17:1).
- El texto sobre `lw-red` usa `lw-surface` fijo (6,2:1), porque el rol `texto` cambia en modo oscuro. Falta un token de texto sobre color: `TODO(tokens)`.

**Fuente**: patrón `.act` / `.act.go` / `.act.alt` / `.act.done` de prototypes/reagenda-chat.html y reagenda-demo.html; acciones de `openspec/changes/coordinate-material-shortage/specs/decision-center/spec.md`.
