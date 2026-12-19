# MensajeChat

Burbuja de mensaje de la conversación, en tres tipos: el agente, otra persona y quien usa la app.

**Base shadcn**: propio. shadcn no trae burbujas de chat; se arma con `div` y las clases de tema (`bg-muted`, `bg-primary text-primary-foreground`).

**Estado**: propuesta de diseño v1.

**Tipos**
- **Agente** (`bg-superficie`, a la izquierda): nombre "Leadway" con el isotipo o un ícono en `lw-teal`. Puede contener TarjetaCuenta y Propuesta.
- **Otra persona** (borde `border-texto/15`, a la izquierda): nombre y cargo.
- **Yo** (`bg-texto text-fondo`, a la derecha).

**Qué aporta quien lo usa**: autor, hora (`lw-tabular`), texto y, opcionalmente, tarjetas dentro del mensaje.

**Reglas**: el agente redacta en frases cortas y nombra a quien decide. Cuando cita a alguien, lo hace con comillas rectas.

**Fuente**: `.m.agent`, `.m.them`, `.m.me` de `prototypes/reagenda-chat.html`; textos de `packages/app-web/src/app/page.tsx`.
