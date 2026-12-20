# Aviso

Mensaje breve sobre el resultado de una acción, con ícono, texto y botón para cerrar.

**Base shadcn**: `Sonner` (`toast.success`, `toast.error`, `toast`) para avisos que aparecen y se van; `Alert` cuando el mensaje queda en la página.

**Estado**: propuesta de diseño v1.

**Variantes**: información (`Info`, `acento`), éxito (`CircleCheck`, `estado-ok`) y error (`OctagonX`, `estado-critico`). El color está solo en el ícono; el texto va en el rol `texto`.

**Reglas**
- Dice lo que pasó según el servidor, no lo que la interfaz supone.
- Un error conserva el último estado confirmado y lo dice.
- Los avisos de error no se cierran solos.

**Accesibilidad**: `role="status"` para información y éxito, `role="alert"` para error. El botón de cerrar lleva `aria-label`.

**Fuente**: `.toast` de los prototipos; escenarios "Pausa confirmada" y "Acción rechazada" de `openspec/changes/add-case-zero-backoffice/specs/case-zero-backoffice/spec.md`.
