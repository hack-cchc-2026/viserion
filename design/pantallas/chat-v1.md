# Chat · caso cero · web móvil · v1

Prototipo interactivo del chat de Carla (jefe de terreno) con Leadway, para el equipo de front. Diseño en el canvas "Leadway · flujos" en Claude, junto con la [bandeja](bandeja-v1.md): una pantalla interactiva (Play) y tres pantallas fijas, una por paso.

## Flujo

1. **Alerta** (lunes 14, 08:00): las 120 planchas de P-TAB para el jueves 17 y el viernes 18 no tienen despacho confirmado; Leadway le pregunta a Rosa.
2. **La cuenta y la propuesta**: Rosa responde "mando 70 el miércoles y 50 el lunes 21". Leadway muestra la cuenta (A1 y A2 en riesgo; B1 5 de 30 y B2 0 de 25; faltan 50, stock físico 0) y propone mover B1 y B2 al piso 6 el viernes 18, con sus controles. Acciones: Aprobar, Corregir, Rechazar, Ver otras opciones.
3. **Aprobada**: la propuesta pasa a "Esperando a Luis"; el plan no cambia hasta su conformidad.
4. **Plan actualizado**: Luis confirma; plan versión 2 con B1 y B2 en el piso 6, registrado con ambas autorizaciones.

Los botones "Simular" son solo del prototipo: en la app esos pasos llegan del servidor. Corregir, rechazar y ver otras opciones no están en este prototipo.

## Componentes

| Parte | Componente Leadway | Base shadcn |
|---|---|---|
| Bandeja / Chat | [Pestanas](../ds/componentes/Pestanas.md) | Tabs |
| Mensajes | [MensajeChat](../ds/componentes/MensajeChat.md) | Propio |
| La cuenta | [TarjetaCuenta](../ds/componentes/TarjetaCuenta.md) | Card + Table + Badge |
| Propuesta | [Propuesta](../ds/componentes/Propuesta.md) | Card + Badge + Button |
| Plan actualizado | [Aviso](../ds/componentes/Aviso.md) | Alert |
| Campo de mensaje | [CampoTexto](../ds/componentes/CampoTexto.md) + [Boton](../ds/componentes/Boton.md) | Input + Button size icon |

## Reglas para implementar

- El estado de la propuesta (Vigente, Esperando a Luis, Aplicada) lo entrega el servidor.
- Las acciones solo se muestran a `site_manager` y solo con la propuesta vigente.
- La lista de mensajes es `role="log"` con `aria-live="polite"` y baja sola al último mensaje.
- Botones y campos de 44 px de alto; cifras con `tabular-nums`.
- Modo oscuro según la propuesta v2 (`design/tokens/tema-oscuro-v2.css`). El canvas muestra el flujo completo en oscuro: la pantalla interactiva y los tres pasos fijos.

## Tablet y escritorio (propuesta de desarrollo, pendiente de diseño)

El canvas define solo el celular. Mientras diseño no entregue otras medidas, la app usa esto:

- **Menos de 1024 px**: igual al canvas, con pestañas Bandeja y Chat. En tablet los mensajes y tarjetas se centran con un ancho máximo de 768 px.
- **1024 px o más**: el encabezado ocupa todo el ancho y las pestañas desaparecen. La Bandeja queda a la izquierda (320 px) y el chat a la derecha, con mensajes y campo de mensaje centrados (máximo 768 px). Las burbujas no pasan de 576 px.

## Textos de ejemplo

La alerta, el mensaje de Rosa, la cuenta y la propuesta salen de `openspec/` y de `packages/app-web/src/app/page.tsx`. Las respuestas de Luis y de Leadway después de aprobar son de ejemplo, escritas para el prototipo.
