# Tasks

## 1. Persistencia, contratos y datos sintéticos (P0)

- [x] 1.1 (Responsable sugerido: S0/db) Agregar `technicalDescription` nullable a `MaterialRequirement` y a los tipos/esquemas v1.1; adaptar carga/lectura del snapshot y comprobar con pruebas de contrato que acepta detalle y null, y que conserva relaciones por `requirementId`.
- [x] 1.2 (Responsable sugerido: S0/db) Completar el seed con descripciones constructivas específicas (perfiles, tornillos, pintura, cerámicos y fragüe) y al menos una partida con varios requerimientos; comprobar carga repetida sin duplicar materiales y preservar unidades, cantidades y estado de stock.
- [x] 1.3 (Responsable sugerido: S0/db) Resolver `Supplier.supplierName` desde `PurchaseOrderLine.supplierId` en la adaptación de lectura y validar el DTO proyectado; comprobar líneas con proveedor, líneas sin proveedor y más de un proveedor para el mismo material sin duplicar ni perder líneas.

## 2. Estado preventivo por material y dashboard (P0)

- [x] 2.1 (Responsable sugerido: S1/engine + bandeja) Adaptar la evaluación existente a cada requerimiento y sus faltantes por bloque, manteniendo el estado global; comprobar material cubierto, proyectado, faltante, demanda simultánea y stock desconocido sin sumar unidades diferentes.
- [x] 2.2 (Responsable sugerido: bandeja/app-web) Extender el DTO de tarjeta y mostrar cada material, descripción técnica, estado, cantidad/unidad y proveedor/estado de OC o responsable/aviso de subcontratista; comprobar acceso desde sesión, validación de respuestas en `lib/contracts` y legibilidad con varios materiales.
- [x] 2.3 (Responsable sugerido: bandeja/app-web) Aplicar tokens de `tokens.css` y verificar la pantalla en móvil y escritorio con `verificar-interfaz`; conservar capturas revisadas y medición con `failing: 0` para el dashboard con una partida de varios materiales y estados mixtos.

## 3. Integración y coherencia funcional (P0)

- [x] 3.1 (Responsable sugerido: S0/S1/bandeja) Verificar el flujo completo desde SQLite/Prisma y seed hasta la tarjeta para compra propia con proveedor y suministro por subcontratista; registrar evidencia de los escenarios de `work-readiness` y regresiones de cobertura, faltante, promesa y dato desconocido.
- [x] 3.2 (Responsable sugerido: responsable de producto) Actualizar `docs/DEFINICION-FUNCIONAL.md` y `docs/coding-and-architecture-rules.md` al aplicar el comportamiento verificado, conservando referencias a `schema.prisma`, tipos compartidos y validación Zod; comprobar enlaces, roles, regla preventiva y estado propuesto/vigente.

## Evidencia local

- Chromium, 1 prueba aprobada. `/api/health` devolvió HTTP 200 con SQLite. La ruta autenticada `/obras/OBRA-CASO-CERO` devolvió HTTP 200 y mostró los dos materiales de P-TAB, el proveedor de P-CER y el responsable de P-PIN. Se usó una sesión de la base sintética.
- La medición de interfaz dio `failing: 0` en 320, 390, 768, 1024 y 1440 px. Se revisaron cuatro capturas a 390 y 1440 px, en claro y oscuro. El contraste bajo de los filtros no seleccionados en oscuro queda como pendiente de diseño.
- La medición y las cuatro capturas se conservaron en `/private/tmp/viserion-materials-evidence/`. Las pruebas de persistencia, contrato y evaluación cubren las regresiones de cobertura, faltante, promesa y dato desconocido.
