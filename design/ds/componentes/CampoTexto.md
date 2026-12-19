# CampoTexto

Campo de texto con etiqueta, ayuda opcional y mensaje de error.

**Base shadcn**: `Field` (`FieldLabel`, `FieldDescription`, `FieldError`) con `Input`.

**Estado**: propuesta de diseño v1.

**Estados**: normal, foco (contorno 2px `lw-teal`), error (borde `lw-red`, ícono `OctagonX` y texto en el rol `texto`) y deshabilitado.

**Qué aporta quien lo usa**: etiqueta, tipo (`text`, `password`), ayuda, error y `autocomplete` (`username`, `current-password`).

**Forma**: la de shadcn Input (`h-9`, `rounded-md`, borde `border-input`, anillo `ring` en el foco). Texto de 16px en móvil para evitar el zoom de iOS (shadcn ya usa `text-base md:text-sm`).

**Accesibilidad**: la etiqueta siempre visible y unida al campo; la ayuda y el error unidos con `aria-describedby`; con error, `aria-invalid="true"`.

**Decisión a validar con diseño**: en modo oscuro el borde rojo da 2,8:1 contra el fondo. El error se entiende por el ícono y el texto, pero conviene un rojo para oscuro.
