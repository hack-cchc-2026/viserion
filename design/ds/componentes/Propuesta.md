# Propuesta

Tarjeta con el frente alternativo que propone el agente, sus controles y las acciones del jefe de terreno: aprobar, corregir o rechazar.

**Base shadcn**: `Card` (`CardHeader`, `CardTitle`, `CardAction` para el `Badge` de estado, `CardContent`, `CardFooter` con `Button`). Rechazar abre `AlertDialog` con `Textarea` para el motivo.

**Estado**: propuesta de diseño v1.

**Estados**
- **Vigente**: acciones Aprobar (primario), Corregir (secundario), Rechazar (peligro) y "Ver otras opciones" (alternativo).
- **Esperando conformidad**: tras aprobar, se muestra quién debe confirmar (el subcontratista de la cuadrilla) y que el plan no cambia todavía.
- **Reemplazada**: después de una corrección, la tarjeta anterior queda punteada y atenuada, con el motivo. No admite acciones.
- **Vencida**: el servidor informa que ya no existe o cambió; se muestra ese estado y ninguna acción.

**Reglas**
- Proponer no reserva ni cambia el plan, y la tarjeta lo dice.
- Rechazar pide motivo. Corregir abre el campo de respuesta.
- Solo el rol `site_manager` ve las acciones; los demás ven la tarjeta sin botones.

**Qué aporta quien lo usa**: el texto de la propuesta, ListaControles, el estado que entrega el servidor y las acciones permitidas.

**Fuente**: `openspec/changes/coordinate-material-shortage/specs/decision-center/spec.md` y `work-readiness/spec.md`; texto de la propuesta de `packages/app-web/src/app/page.tsx`; tarjeta "Propuesta" de `prototypes/reagenda-chat.html`.
