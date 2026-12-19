# ChipSugerencia

Píldora punteada con una respuesta sugerida que completa el campo de mensaje sin enviarlo.

**Base shadcn**: `Button` con `variant="outline" size="sm"` y clases `rounded-full border-dashed`.

**Estado**: propuesta de diseño v1. En los prototipos solo aparece en la demo, para probar respuestas del proveedor.

**Cuándo usarlo**: bajo el campo de respuesta, cuando hay respuestas típicas que la persona puede editar antes de enviar. Nunca para acciones que cambian el plan: esas van con Boton.

**Qué aporta quien lo usa**: el texto visible y el texto que se pone en el campo.

**Forma**: Button `variant="outline" size="sm"` con `rounded-full border-dashed text-muted-foreground`.

**Fuente**: `.chip` de `prototypes/reagenda-demo.html` ("Probar: llega todo", "Probar: más que la orden").
