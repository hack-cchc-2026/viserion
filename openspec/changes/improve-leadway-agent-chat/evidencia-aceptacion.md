# Evidencia de aceptación

Ensayo local del 20 de diciembre de 2026 con SQLite temporal, datos sintéticos, modelo fijo de prueba y transporte simulado. La cobertura siguiente se ejecutó en varios escenarios reproducibles.

| Escenario | Resultado observado |
|---|---|
| Compras e historial | El catálogo lista OC propias y registra solicitante, destinatario y consulta. La recepción conserva el original tras cerrar y reabrir la conexión SQLite. |
| Respuesta inédita y original sin resolver | Se aceptaron 80 y 40 planchas en fechas distintas. Ante fallo del modelo, Carla recuperó el original intacto una sola vez. Otra sesión no lo recibió. |
| Negativa, búsqueda y decisión humana | La negativa generó un aviso dirigido sin cambiar el inventario. Se probaron el agotamiento, otra opción y la suspensión y reanudación. En la simulación de dos empresas, el plan pasó de v1 a v2 solo con la última conformidad. |
| Comparación | La línea base arroja 32 horas-hombre ociosas, el movimiento de un bloque deja 16 y el movimiento de dos bloques con la segunda cuadrilla deja 0. Las opciones demandan 90 y 180 perfiles, respectivamente, con 380 disponibles. El atraso queda desconocido en los tres escenarios porque falta la fecha objetivo. |
| API de revisión | `POST /api/reviews` devolvió revisión 1, plan v1, `isCurrent: true` y cuatro partidas. En la misma base se listó OC-1043, se registró una consulta y la negativa inédita «Se averió el camión», se pidió otra opción y se suspendió la búsqueda. Tras reabrir SQLite se recuperó el historial, se recibió el compromiso 80/40 y el endpoint devolvió revisión 2 vigente. Terreno reanudó y recibió una propuesta nueva. Plan v1 y cero reservas al cierre. |
| Interfaz | Por indicación del usuario, las pruebas de navegador y las capturas quedan fuera de la aceptación de este cambio. |

Pasaron 195 pruebas del agente, 41 del motor, 29 de persistencia y 30 de la aplicación web y sus contratos. La validación estricta de OpenSpec aprobó 12 de 12 elementos.

Pruebas de regresión de la conexión a `/api/reviews`. El transporte del chat solicita el modo de solo lectura y la búsqueda reutiliza su respuesta. Tras cambiar la revisión, un fallo HTTP bloquea la propuesta y el siguiente intento recupera la revisión nueva. El lote prueba una comprobación por obra y entrega esa evaluación al flujo preventivo.

## Revisión técnica de contratos

- S0 produce líneas de OC y proveedores para S2 y el chat. `supplierId` conserva su identidad, y la fecha de emisión admite datos históricos sin fecha. El delta `describe-materials-per-work-item` puede consumir esa referencia para su tarjeta y conservar su propio `requirementId`.
- S3 entrega compromisos verificados a S1 y conserva el original y su asociación para S5. El historial y las notificaciones se derivan de los registros existentes. Las pruebas aplican RN4 y RN10 al inventario y la interpretación.
- S4 entrega las opciones y decisiones al chat y S5. `optionId` y `moves` son opcionales para las propuestas históricas. El delta `add-live-multiuser-chat` mantiene su entrada de conformidad y la adapta por receptor. Las pruebas aplican RN13, RN14 y RN18 a la conformidad, la transacción y la pausa.
- El botón de `coordinate-material-shortage` sigue recibiendo `{ newEntries }`. El modo de sincronización valida su propio intercambio. Al incorporar los deltas a las especificaciones vigentes se actualiza conjuntamente el catálogo de `agent-tools`.

La revisión contrastó las implementaciones que producen y consumen cada dato. La incorporación a las especificaciones vigentes conserva su revisión humana. [Persistencia Prisma](../../../packages/db/prisma/schema.prisma) · [Contratos v1.1](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) · [Diseño del cambio](design.md).
