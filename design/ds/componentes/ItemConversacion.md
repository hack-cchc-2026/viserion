# ItemConversacion

Fila de la lista de conversaciones: persona, cargo, hora del último mensaje y cuántos mensajes nuevos hay.

**Base shadcn**: `Item` (`ItemContent`, `ItemTitle`, `ItemDescription`, `ItemActions`) con `Badge` para el contador.

**Estado**: propuesta de diseño v1.

**Estados**: normal, activa (`bg-superficie`, texto del nombre en semibold) y con mensajes nuevos (contador `bg-texto text-fondo`).

**Qué aporta quien lo usa**: nombre, cargo, hora y número de mensajes nuevos.

**Reglas**: la fila activa no se marca solo con color: lleva `aria-current="true"`. El contador tiene texto para lectores de pantalla ("2 mensajes nuevos").

**Fuente**: `.ci`, `.nm`, `.sb` de `prototypes/reagenda-chat.html`; personas y cargos de los prototipos.
