# Design

## Context

Ver [proposal.md](proposal.md) y [spec delta](specs/work-readiness/spec.md). En el modelo actual, `MaterialRequirement` ya relaciona `workId`, `requirementId`, `workItemId` y `materialId`, y admite varios requerimientos para una partida. `WorkAssignment.requirementId` conserva el requerimiento que consume cada bloque; inventario, recepciones y líneas de OC se identifican por `materialId`. `PurchaseOrderLine.supplierId` se relaciona con `Supplier`, pero el contrato v1.1 no entrega actualmente el nombre del proveedor.

La evaluación de S1 informa disponibilidad, faltantes y restricciones; `/obras/[workId]` adapta evaluaciones a `WorkItemCardView` para la tarjeta «Estado de partidas». Se debe conservar el significado actual del estado global, el orden de consumo, la distinción entre stock `null` y cero, las promesas y la regla de que el subcontratista no requiere OC.

## Goals / Non-Goals

**Goals:**

- Mantener identidad y descripción de cada requerimiento de material hasta la tarjeta del dashboard.
- Mostrar detalles constructivos y estado preventivo separados por material, con proveedor y evidencia de compra cuando existan.
- Mantener una representación explícita del responsable/aviso para el suministro del subcontratista.
- Usar datos sintéticos con más de un requerimiento en al menos una partida, sin confundir stock ni unidades entre materiales.

**Non-Goals:**

- Crear un catálogo corporativo global, normalizar especificaciones entre obras o proponer sustitutos.
- Cambiar reglas de consumo, asignación de stock, evaluación de cobertura o autorización de compras.
- Exponer contactos personales de proveedores en el dashboard; el dato requerido es su nombre comercial y estado de compra.

## Decisions

### Descripción técnica en `MaterialRequirement`

Agregar `technicalDescription` nullable a `MaterialRequirement` y a la interfaz compartida `MaterialRequirement`. La descripción corresponde al requerimiento en contexto de obra y material (por ejemplo, perfil galvanizado 60×38×0,85 mm; tornillo punta fina 6×1”; pintura látex lavable blanco; cerámico muro 30×60 cm; fragüe gris), no a un catálogo canónico. Nulo o texto vacío se adapta como «Detalle pendiente»; no cambia la identidad ni el cálculo del material.

Se elige un campo de texto acotado en el requerimiento en lugar de una nueva entidad global: el material forma parte de la especificación y cubicación de esa partida, y puede tener descripciones distintas entre obras. Prisma conserva la relación existente de uno a varios requerimientos por partida. El adaptador y `materialRequirementSchema` validan una longitud máxima práctica y `null` legado; no se infiere que un dato existe solo por aparecer en esta propuesta.

### Estados por material derivados de evidencia existente

No persistir un segundo estado que pueda divergir de stock y evaluación. Para cada requerimiento, el adaptador del dashboard agrupa las asignaciones por `requirementId`, las líneas de OC/compromisos y el inventario por `materialId`, y deriva el estado con la evaluación vigente de S1: cubierto, en riesgo por entrega proyectada, con faltante o por verificar. Los faltantes muestran cantidad, unidad y bloque/fecha aplicables. El estado global actual de partida permanece como resumen.

Cada estado conserva su evidencia de origen. Si el stock es desconocido, no se representa como cero ni como cubierto (RN7). Una partida con materiales diferentes no suma cantidades entre unidades incompatibles; los faltantes agregados existentes siguen siendo los que calcula S1.

### Proveedor y suministro de subcontratista

El contrato persistido de `PurchaseOrderLine` conserva `supplierId`; no duplicar el nombre comercial en Prisma. La lectura de obra resuelve `Supplier.supplierName` mediante la relación existente y lo proyecta en el DTO de pantalla junto con `supplierId`, línea/OC, `orderStatus` y cantidades. El esquema Zod de intercambio valida el nombre proyectado como campo opcional nullable, documentando que es una adaptación de Prisma y no una columna de la línea.

Para `suppliedBy: subcontractor`, no fabricar una línea ni proveedor: mostrar responsable de suministro derivado del `WorkAssignment.crewId`/`Crew.ownerActorId` y organización, junto con la existencia/estado del aviso S6 cuando haya evidencia. Si un requerimiento tiene varias líneas, mostrar cada relación de proveedor y su estado; si no tiene línea identificable, marcar compra/proveedor como pendiente según el estado de restricción, sin atribuir un proveedor.

### Productor y consumidores

Actualizar Prisma, tipos de `packages/db/src/contracts/v1.1.ts`, validación en `packages/app-web/src/lib/contracts/v1.1.schemas.ts`, adaptadores que crean y leen snapshots, fixtures y seed. El snapshot mantiene los requerimientos, líneas, inventario y asignaciones como fuentes; la adaptación de proveedor se resuelve en el servidor autorizado por `lib/auth`. El frontend recibe datos ya validados mediante los contratos de `lib/contracts` y no consulta Prisma ni vuelve a calcular cobertura.

La tarjeta «Estado de partidas» lista cada material en un bloque compacto con nombre y detalle, distintivo de estado, saldo/faltante/unidad y proveedor o responsable cuando se conozca. Los detalles ampliados conservan fechas, tramos comprometidos y motivo de restricción. Se aplica `usar-tokens-diseno` en implementación; no introducir valores visuales fuera de `tokens.css`.

## Risks / Trade-offs

- [Riesgo] Texto libre puede ser inconsistente entre obras → usar una etiqueta de campo clara, longitud validada y datos de ejemplo concretos; dejar normalización futura fuera de este cambio.
- [Riesgo] Un requerimiento puede repartirse entre varias líneas o proveedores → presentar relaciones separadas por línea y no resumirlas como un proveedor único.
- [Riesgo] El estado por material podría duplicar la lógica de S1 → derivarlo de evaluación y evidencia en el adaptador, sin introducir una segunda fuente persistida.
- [Riesgo] Más detalle puede alargar las tarjetas → limitar el resumen a una línea descriptiva y material/estado por fila, dejando evidencia extensa en el detalle expandible.

## Migration Plan

SQLite usa `prisma db push` al iniciar. Añadir la columna nullable evita exigir backfill para bases existentes; actualizar el seed de forma idempotente para completar las descripciones y modelar una partida con varios materiales. Rollback de código elimina la lectura del nuevo campo; no requiere borrar datos. Verificar que una base previa con el campo ausente se actualice y que los registros sin descripción sigan cargando como dato pendiente.

## Open Questions

Ninguna que bloquee el alcance. La longitud máxima exacta de `technicalDescription` puede fijarse al implementar junto al límite de UI, manteniendo el campo de texto y la compatibilidad con null.
