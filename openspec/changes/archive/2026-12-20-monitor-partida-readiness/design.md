# Design

## Context

El [caso cero](../../../../docs/DEFINICION-FUNCIONAL.md#101-caso-cero-el-caso-del-pitch) empieza el lunes 14 de diciembre de 2026 a las 08:00 en America/Santiago. El botón «Revisar ahora» simula el reloj diario. S1 revisa la versión de obra confirmada y recalcula al recibir nueva evidencia validada.

## Goals / Non-Goals

Identificar el primer bloque afectado y contactar al responsable sin comprar, mover cuadrillas ni convertir promesas en stock.

La [primera entrega de cuatro horas](../../../../docs/PLAN-MVP-CASO-CERO.md#tasks) cubre P-TAB por servicio o API. La carga de entradas estructuradas corresponde a S0 de coordinación. La identidad y versión de archivos adjuntos quedan por acordar con S0 [R]. El análisis semántico de archivos, su clasificación y el vínculo con entidades se proponen para [S10](../../ingest-worksite-documents/design.md).

## Decisions

**Intercambios según el [contrato v1.1](../../coordinate-material-shortage/design.md), relacionado con [schema.prisma](../../../../packages/db/prisma/schema.prisma) y [sus validaciones de intercambio](../../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts).**

| Productor → consumidor | Insumo o resultado |
|---|---|
| S0 (coordinación) → S1 (vigilancia) | Revisión de obra con asignaciones, requerimientos, líneas de OC, recepciones, stock, reservas, responsables y evidencia. S1 arranca con el ejemplo sintético acordado en el plan 1.2 y verifica por API con la revisión cargada en 1.3. |
| S3 (coordinación) → S1 | Tramos confirmados vinculados a la línea de OC y al mensaje original. La interpretación del texto en vivo y las aclaraciones son de S3. |
| S1 → S4 (coordinación) | Evaluación por partida y revisión con faltantes por `assignmentId`, restricciones y evidencia. S4 comprueba frentes elegibles y coordina la corrección y la doble conformidad antes de versionar el plan. En el agente con herramientas acotadas propuesto en [coordinación](../../coordinate-material-shortage/design.md), `evaluar_cuadrillas` envuelve el cálculo de S1 y `notificar_usuarios` consume `InternalNotice`. |
| S6 → S1 | Aviso de llegada del subcontratista para la proyección; no incrementa existencias. |
| S7 → S1 | Parte diario por asignación, ejecutado acumulado, avance y desviación. S7 persiste en `DailyProgressReport` y `DailyProgressEntry` de [schema.prisma](../../../../packages/db/prisma/schema.prisma). `POST /api/progress` valida el cuerpo con [`progress.schemas.ts`](../../../../packages/app-web/src/lib/contracts/progress.schemas.ts) y el actor con su sesión; el servicio de DB vuelve a validar rol, obra, jornada y asignaciones. S1 consume `progress` y `deviation` mediante `ReadinessEvaluation` v1.1, validados por [`v1.1.schemas.ts`](../../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts). El plan y el inventario no cambian. |

S1 toma partidas dentro de la ventana configurable (14 días de ejemplo). Por material, asignar el stock libre por hora de inicio y proyectar aparte los tramos pendientes. Una recepción sustituye la parte recibida de su compromiso. Comparar con cantidad programada × consumo por unidad. No duplicar el agregado diario. Para P-TAB el consumo de prueba es una plancha por unidad.

**Primer incremento del cálculo.** El núcleo puro `packages/engine/src/cobertura.ts` recibe un requerimiento, asignaciones, stock libre y tramos con disponibilidad previamente normalizada; devuelve cobertura y faltante por asignación sin modificar los insumos. Las pruebas aisladas usan el ejemplo P-TAB. No sustituye la integración con S0/S3, la normalización de fechas, la deduplicación de recepciones ni la evaluación completa. Para demandas simultáneas insuficientes entrega `concurrentDemands[]`: identificadores de asignación, cantidad conjunta requerida, disponible y faltante, con reparto pendiente de terreno. No atribuye el material a una cuadrilla. S4 no propone un frente mientras exista un reparto pendiente. Este campo amplía `ReadinessEvaluation` en [los tipos compartidos](../../../../packages/db/src/contracts/v1.1.ts) y [su esquema de intercambio](../../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts); [schema.prisma](../../../../packages/db/prisma/schema.prisma) no tiene un modelo de evaluación persistente. El núcleo no convierte este incremento en tarea 1.1 terminada: faltan la integración y los demás escenarios.

**Acuerdo de demanda simultánea (tarea 1.1).** Vichi y el equipo confirmaron el escenario de dos cuadrillas con 25 m² de demanda concurrente y 30 m² disponibles. S1 informa el déficit conjunto de 20 m² y mantiene visibles ambas demandas; el reparto queda a cargo de terreno. S4 espera esa decisión y no adjudica ni propone un frente usando el saldo disputado.

**Acceso al chat de responsables (alcance confirmado por Vichi).** El chat interno permite iniciar sesión a administración, terreno, compras, bodega y subcontratistas. S0 carga cuentas por actor y correo único, no por rol único: Luis (`ACT-SUB-TB`) mantiene la conformidad de tabiques y Diego (`ACT-SUB-PIN`) puede responder por pintura. El proveedor sigue siendo un actor de prueba operado por el equipo, sin sesión web. Las API administrativas y la decisión de propuestas conservan sus permisos actuales.

Los avisos se persisten como `InternalNotice` en [schema.prisma](../../../../packages/db/prisma/schema.prisma), con destinatario por actor, obra, partida, material y revisión. La bandeja los expone mediante [`inbox.schemas.ts`](../../../../packages/app-web/src/lib/contracts/inbox.schemas.ts), que reutiliza fechas de [v1.1.schemas.ts](../../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts); el chat reconstruye mensajes desde `InternalNotice` y `AuditEventRecord`. El cálculo de cobertura no se persiste. El aviso de llegada del subcontratista no crea una `Receipt` ni modifica `InventoryRecord`; queda guardado como aviso interno hasta que bodega registre una recepción efectiva.

**P-TAB.** La revisión inicial tiene la OC-1043 aprobada, stock libre de planchas 0 y ningún tramo confirmado. A1 y A2 (TB1 y TB2 en §10.1) corresponden al piso 5 norte y demandan 35 y 30 el jueves 17. B1 y B2 (TB3 y TB4) corresponden al piso 5 sur y demandan 30 y 25 el viernes 18. Al revisar, la restricción de despacho sin confirmar genera un aviso a terreno con partida, material, OC, cantidad y bloques. El orquestador consulta a S5 para respetar la pausa y registra el aviso cuando lo envía. Se usa la deduplicación por tipo, obra, partida, material y revisión. La consulta al proveedor conserva su clave independiente por línea y revisión en S3.

**Tablero y avance (HU-2/HU-11).** S1 evalúa las cuatro partidas desde la revisión de S0 y consume el resumen de S7 para el avance. S7 identifica el parte por obra y fecha, reemplaza sus líneas al reenviar la misma jornada y deja evidencia por partida. La jornada anterior de P-MOL registra 100 m; al informar 30 de los 40 m de hoy, el total es 130/200 (65 %), la desviación es −10 m, quedan 10 m de la jornada y 70 m del total. La ausencia de parte permanece distinta del cero informado. El resultado no modifica plan ni inventario. S7 valida el rol de terreno y la pertenencia de obra, jornada y asignaciones; la pausa bloquea los avisos y acciones del agente en S1/S2/S6.

S2 compara cubicación con las cantidades de líneas de OC asignadas al requerimiento propio. S6 verifica avisos del subcontratista. Ambos usan el chat interno, la misma clave de deduplicación de avisos, el registro y la pausa de S5.

La carga CSV provisional de S0 incorpora P-CER, P-PIN y P-MOL con los valores declarados en el [README del caso sintético](../../../../packages/db/src/contracts/mocks/caso-cero-ptab/README.md). El servicio `reviewPtabDispatch` lee la obra de SQLite y persiste un aviso a terreno con clave por tipo, obra, partida, material y revisión; una segunda revisión conserva una fila. Comprueba la pausa antes de escribir y deja un evento de auditoría. `InternalNotice` es un modelo nuevo en [schema.prisma](../../../../packages/db/prisma/schema.prisma); todavía no hay un esquema de intercambio propio. Desde «Revisar ahora» del chat (`coordinate-material-shortage`), `GET /api/conversation` entrega el aviso a su destinatario como mensaje del agente. Los JSON del contrato siguen representando solo P-TAB.

## Risks / Trade-offs

P1–P3 de la sección 0 siguen por confirmar. Para ensayar se usan bloques 08:00–12:00 y 13:00–17:00, recepciones sin hora desde la siguiente jornada y aviso dos días antes del primer bloque. Un empate sin stock suficiente requiere decisión de terreno. El motor no elige una cuadrilla arbitrariamente.
