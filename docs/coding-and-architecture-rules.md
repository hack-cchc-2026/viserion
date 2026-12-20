# Leadway · Diccionario de reglas y arquitectura

Para revisar un cambio, busca su regla o componente, sigue el intercambio entre slices y comprueba el caso indicado. Los ejemplos son criterios de revisión con datos sintéticos. No acreditan una prueba ejecutada.

## Fuentes y estado

- [Definición funcional](DEFINICION-FUNCIONAL.md#8-reglas-de-negocio) · La sección 8 define las reglas y la sección 0 identifica las decisiones y preguntas abiertas. **[D]** decisión del equipo, **[V]** validación con el rubro, **[H]** hipótesis y **[R]** recomendación. Los números junto a D remiten a la decisión correspondiente.
- [Arquitectura](arquitectura/diagrama/reagenda.json) · Fuente de los identificadores, conexiones y límites. Consulta la [vista generada](arquitectura/diagrama/reagenda.md) y el [procedimiento de actualización](arquitectura/diagrama/README.md).
- [OpenSpec](../openspec/) · Los diseños y escenarios en `changes/` son propuestas. Solo `specs/` describe comportamiento vigente. Si las fuentes difieren, registra la discrepancia antes de cambiar una decisión.

## Gestión de paquetes

Usar siempre la CLI de `pnpm` en este repositorio para instalar, agregar, actualizar y quitar dependencias, así como para ejecutar scripts y binarios de los paquetes del workspace. Esta regla se aplica al trabajo local y a las automatizaciones. La versión del gestor se declara en [`package.json`](../package.json) y las dependencias resueltas se registran en [`pnpm-lock.yaml`](../pnpm-lock.yaml).

## Convenciones TypeScript de `packages/app-web`

Estas convenciones aplican al código TypeScript de `packages/app-web`:

- Preferir un enfoque funcional e inmutable: construir flujos y pipelines descriptivos con transformaciones puras de TypeScript en vez de mutar valores de forma imperativa. Evitar bibliotecas como RxJS cuando TypeScript puro resuelva el caso.
- Mantener las reglas de negocio centralizadas en `enum` o diccionarios tipados, evitando duplicarlas como condiciones o valores dispersos por la aplicación.
- Definir cada `type` e `interface` en su propio archivo individual.
- Preferir funciones flecha, incluidas las funciones exportadas, salvo que un requisito del framework o de la API indique otra forma.
- Mantener seguridad de tipos de extremo a extremo: definir tipos propios explícitos, evitar `any` y aserciones injustificadas, y validar los datos externos en los límites del sistema.
- Mantener la lógica de negocio en funciones claras y legibles, con nombres expresivos y pasos directos; evitar atajos o soluciones improvisadas que oculten las reglas o los errores.

## Reglas de negocio

La columna de componentes indica por dónde empezar la revisión. OC significa orden de compra e ITO significa inspección técnica de obra.

| ID | Regla | Base | Componentes | Caso que comprobar |
|---|---|---|---|---|
| RN1 | La partida es la unidad que se sigue. Toda alerta, restricción, avance y registro nombra una partida. | [D2] | `db`, `bandeja` | Desde la alerta se identifica la partida y su obra. |
| RN2 | Una OC puede llegar en varias entregas. Eso es normal. Solo hay restricción si falta material al inicio de un bloque. | [V] | `motor` | Dos entregas que cubren el bloque a tiempo no generan faltante. |
| RN3 | Stock disponible = recibido por guía − retirado − reservado. | [V] | `motor`, `db` | 100 recibidas, 20 retiradas y 15 reservadas dejan 65 libres. |
| RN4 | Una promesa o un aviso de entrega no aumenta el stock. Solo cuenta como proyección. | [H] | `interp`, `motor` | Una promesa de 50 cambia la proyección y deja intacto el inventario. |
| RN5 | El material se asigna por orden de inicio de bloque, sin contar dos veces una recepción o una reserva. | [D2] | `motor` | Con 70 libres y dos bloques sucesivos de 50, al segundo le faltan 30. |
| RN6 | Si el subcontratista suministra, su OC no se controla y su ausencia no es faltante. Se exige el aviso de recepción a bodega dentro del plazo. | [D8] | `orq`, `canal` | Al vencer el plazo sin aviso, abrir la restricción por aviso pendiente sin alertar por falta de OC. |
| RN7 | Un dato vacío es «desconocido», no cero. No permite marcar verde. | [H] | `motor`, `bandeja` | Distinguir una cantidad vacía de un cero informado. |
| RN8 | Si dos fuentes discrepan, se muestran ambas y el saldo no se usa hasta que alguien corrija. | [H] | `motor`, `bandeja` | Mostrar los dos valores en conflicto y bloquear el saldo. |
| RN9 | Una sola consulta por línea y revisión, aunque se revise varias veces. | [H] | `orq`, `db` | Repetir la revisión de la misma línea produce una sola consulta. |
| RN10 | Respuesta ambigua o mayor que el saldo: se pide aclaración y no cambia lo confirmado. | [H] | `interp`, `motor` | Si quedan 40 y se prometen 45, conservar la confirmación previa. Si la interpretación trae un día que no figura en el texto, pedir aclaración. |
| RN11 | Cada restricción va al responsable de la tabla de F3. Sin responsable conocido, se pregunta adentro. | [V] | `orq`, `canal` | Sin contacto válido, la consulta queda dentro de la obra. |
| RN12 | Un frente alternativo exige misma especialidad, material libre, predecesoras listas, liberación y cuadrilla disponible. | [V] | `motor` | Descartar un frente con material pero con una predecesora pendiente. |
| RN13 | Mover una cuadrilla exige aprobación del jefe de terreno y conformidad de su empresa. | [V] | `orq`, `db` | La aprobación de terreno por sí sola deja el movimiento pendiente. |
| RN14 | El plan no cambia hasta tener ambas conformidades. Cada cambio crea una versión nueva. | [H] | `db`, `orq` | Al completar las conformidades se conserva la versión anterior. |
| RN15 | Si los datos cambian, la propuesta vigente deja de valer y se recalcula. | [H] | `motor`, `orq` | Cambiar el stock entre propuesta y aprobación impide aplicar la revisión anterior. |
| RN16 | Cambiar lo especificado requiere ITO y proyectista por escrito. El agente no lo propone como ejecutable. | [V] | `orq`, `bandeja` | Un material sustituto no aparece como alternativa ejecutable. |
| RN17 | Ventana de anticipación configurable por obra. Valor de partida: 14 días. | [H] | `reloj`, `motor` | Al reducir la ventana, excluir una partida fuera del nuevo plazo. |
| RN18 | En pausa el agente no envía, no propone y no aplica. | [D1] | `orq`, `canal` | Pausar justo antes de confirmar impide aplicar y enviar. |
| RN19 | La unidad de cálculo es la asignación de trabajo: una cuadrilla, un frente, un bloque horario y una cantidad. | [D2] | `motor`, `db` | Dos bloques de una partida conservan asignaciones distintas. |
| RN20 | Material de una asignación = cantidad programada × consumo por unidad del requerimiento. | [D2] | `motor` | 12 unidades a 3 planchas por unidad exigen 36, sin sumar el total diario. |
| RN21 | Una recepción cuenta desde su fecha y hora. Si solo se sabe el día, cuenta desde la jornada siguiente. | [R] | `motor`, `db` | En el ensayo P2 una guía sin hora no cubre el bloque de esa tarde. |
| RN22 | El jefe de terreno carga el parte diario al cierre de cada jornada. Si falta, el agente se lo recuerda. | [D2] | `reloj`, `canal` | Dos revisiones al vencimiento generan un solo recordatorio por obra y jornada. |
| RN23 | Avance físico de la partida = ejecutado acumulado ÷ cantidad total. Desviación = ejecutado − programado. | [D2] | `motor`, `bandeja` | Con 40 de 100 ejecutadas y 50 programadas al cierre, mostrar 40 % y −10 unidades. |
| RN24 | El saldo no ejecutado se muestra, pero no reprograma asignaciones sin pasar por F4. | [R] | `motor`, `orq` | El saldo pendiente actualiza la previsión y conserva el plan. |

## Arquitectura y límites

| Componente | Responsabilidad | Qué verificar al cambiarlo |
|---|---|---|
| `reloj` | Dispara la revisión diaria o manual. | El botón simula el reloj. Repetir el disparo conserva la deduplicación. |
| `orq` | Coordina la revisión y el bucle agéntico acotado (`maxSteps`) desde los manejadores de rutas de Next.js y `packages/agent` sobre un catálogo cerrado de seis herramientas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta` y `notificar_usuarios`, propuesta `[R]` en `coordinate-material-shortage`). | Comprueba pausa (`RN18`), permisos de servidor, revisión, vigencia y tope de iteraciones antes de actuar. `confirmar_propuesta` nunca confía en el rol enviado por el modelo: exige identidad verificada por servidor y doble conformidad (`RN13`, `RN14`). Una respuesta de chat por sí sola no autoriza un cambio de plan. |
| `motor` | Calcula cobertura, avance y alternativas en TypeScript puro. | Para los mismos datos da el mismo resultado sin consultar la base ni el modelo. Ante empate con stock insuficiente decide terreno. |
| `interp` y `claude` | `packages/agent` usa Claude mediante el AI SDK de Vercel (`ai` + `@ai-sdk/anthropic`) para redactar, extraer datos estructurados y seleccionar entre las seis herramientas acotadas. | Validar entradas y salidas de herramientas con Zod. En `interpretar_respuesta_proveedor`, conservar el original y exigir validación determinista (identidad, cantidades, línea y respaldo en texto, `RN4` y `RN10`). Ignorar y registrar instrucciones ajenas. Registrar cada invocación en `AuditEventRecord`. |
| `canal` y `chat` | Entregan mensajes internos en conversaciones por rol. Los avisos preventivos se registran en `InternalNotice` antes de mostrarse. | Verificar destinatario, revisión y pausa. `construirConversacion` reconstruye los avisos dirigidos al actor; `GET /api/inbox` los adapta al contrato de bandeja. Los avisos de recepción no incrementan existencias. La demo no envía mensajes fuera de la aplicación. |
| `bandeja` | Presenta partidas, avance, alertas y decisiones por rol. | Distinguir stock real, proyección, dato pendiente y evidencia en conflicto. |
| `app-web` (capas) | Cada pantalla protegida usa `RoleGate` o `requireSession()` de `lib/auth`, la única fuente de sesión, roles y protección de rutas `/api`. Las pantallas interactivas consumen `app/api` mediante `lib/api` y hooks de React Query. Las páginas que solo muestran datos pueden leerlos en el servidor después de `requireSession()`. | La sesión se revisa en la página o en la ruta `/api`, nunca solo en un layout. Validar cada respuesta con los esquemas Zod de `lib/contracts`. Los datos del servidor viven solo en React Query, separados por actor, y la interfaz no los modifica antes de que el servidor confirme. Zustand guarda solo estado de pantalla y se reinicia al cambiar de sesión. Los datos de prueba se activan con `NEXT_PUBLIC_API_MOCKS` solo en desarrollo y quedan aislados en `lib/api/mock`. |
| `csv` y `db` | Los CSV sintéticos alimentan SQLite mediante Prisma. | Preservar obra, origen, revisión e historial. Repetir cargas no duplica guías. Un fallo al aplicar conserva el plan anterior. |

### Actores

| ID del diagrama | Autoridad o intervención |
|---|---|
| `admin` | El administrador de obra configura y pausa el agente. |
| `jefa` | El jefe de terreno carga el parte, revisa alternativas y aprueba o corrige. |
| `compras` | Abastecimiento recibe el aviso de OC propia faltante. El agente nunca emite ni aprueba una OC. |
| `prov` | El proveedor informa compromisos de despacho. |
| `sub` | El subcontratista da conformidad por su cuadrilla y avisa la recepción de su material. |
| `bodega` | El jefe de bodega recibe el aviso. Solo la recepción efectiva incrementa existencias. |

**Acceso y backoffice del caso cero [R].** `db` persiste cuentas y sesiones sintéticas. El servidor de `app-web` deriva actor y rol de la sesión antes de entregar datos a `bandeja` o enviar acciones al `orq`. Revisar RN13, RN14 y RN18. [Acceso](../openspec/changes/archive/2026-12-19-add-demo-role-login/design.md), [backoffice](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/design.md).

## Contratos entre slices

Los enlaces llevan a los diseños propuestos. La referencia de persistencia es [schema.prisma](../packages/db/prisma/schema.prisma); las formas y validaciones de intercambio están en [v1.1.schemas.ts](../packages/app-web/src/lib/contracts/v1.1.schemas.ts), con [tipos compartidos](../packages/db/src/contracts/v1.1.ts). Al documentar o modificar un contrato, relaciónalo siempre con el esquema de persistencia y registra adaptaciones, campos sin modelo y validaciones pendientes. Revisa productor, consumidores y escenarios de bloqueo; la existencia de una forma de intercambio no demuestra persistencia ni comportamiento ejecutado.

| Slice | Intercambio y límite | Referencia |
|---|---|---|
| S0 · Datos | Provee a todos evidencia por obra y revisión, `requirementId` y `specialty` del contrato v1.1 para enlazar plan y requerimientos con distinto material dentro de una partida, y reinicio atómico a versión 1 restringido al administrador. La pertenencia del requerimiento a la partida de la asignación sigue pendiente de verificar. Cada recepción tiene exactamente un origen de la misma obra y material, `lineId` para compra propia o `noticeId` para suministro del subcontratista. | [Contrato v1.1 y relación con Prisma](../openspec/changes/coordinate-material-shortage/design.md) |
| S1 · Cobertura | Recibe plan, stock, compromisos, avisos y avance. Entrega faltantes por asignación al tablero y a S4; para demanda simultánea insuficiente entrega `concurrentDemands[]` con déficit conjunto y reparto pendiente de terreno. Una recepción sustituye la porción recibida del compromiso. Consume `progress` y `deviation` de S7; v1.1 valida esos valores, no el parte diario. | [Vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/design.md) |
| S2 · Compra propia | Compara requerimiento y OC asignada. Si falta OC avisa a abastecimiento sin inventar una línea. | [Vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/design.md) |
| S3 · Proveedor | Consulta por línea y revisión (`contactar_proveedores`) e interpreta compromisos (`interpretar_respuesta_proveedor`). Devuelve a S1 los tramos confirmados tras validación determinista. Una respuesta ambigua queda por aclarar. | [Coordinación](../openspec/changes/coordinate-material-shortage/design.md) |
| S4 · Alternativas | Usa la evaluación de S1 (`evaluar_cuadrillas`) para proponer frentes y recalcular tras corrección de terreno en el paso 5 (`redistribuir_carga`). Si `concurrentDemands[]` tiene un reparto pendiente, espera la decisión de terreno. Una corrección invalida la propuesta sin versionar el plan. `confirmar_propuesta` aplica la versión 2 solo con doble conformidad verificada por servidor. `POST /api/proposals/[proposalId]/decision` valida el intercambio con [proposal-decision.schemas.ts](../packages/app-web/src/lib/contracts/proposal-decision.schemas.ts), llama a `decideProposal` de `packages/agent/src/orquestador` y guarda con `persistProposalReview` de `packages/db/src/s4`, que escribe en una transacción la decisión (`DecisionEventRecord`), el estado de la propuesta (`AlternativeProposalRecord`), la revisión de `Work`, la liberación del frente corregido (`WorkFront` y sus `WorkAssignment` candidatas) y su evento (`AuditEventRecord`). Exige terreno de la obra, agente activo y propuesta vigente; si no, responde 409 sin cambios. La aprobación llega a `espera_conformidad`; la confirmación del subcontratista sigue sin conectar a la pantalla. `GET /api/inbox` no persiste un agregado: `buildInbox` lo reconstruye con evaluación S1 y propuestas guardadas, y la ruta agrega avisos `InternalNotice` dirigidos al actor. `POST /api/conversation/messages` valida entrada/salida con `conversation.schemas.ts`; administración y terreno ejecutan el agente acotado, y otros cargos guardan mensajes internos. Los mensajes se adaptan a `AuditEventRecord`; los avisos S6 usan `InternalNotice`. La persistencia se define en [schema.prisma](../packages/db/prisma/schema.prisma); `conversation.schemas.ts` e `inbox.schemas.ts` validan los intercambios y reutilizan esquemas de [v1.1.schemas.ts](../packages/app-web/src/lib/contracts/v1.1.schemas.ts) donde corresponde. No hay modelo dedicado de mensajes ni esquema dedicado para `InternalNotice`; en `/chat` el agente responde en lenguaje natural de obra sin códigos internos y `/admin` (`HistoryTimeline` + `audit-view.ts`) destaca los eventos `action: "tool:*"` desde `AuditEventRecord` (capacidad vigente en [agent-tools](../openspec/specs/agent-tools/spec.md)). `packages/app-web/src/lib/s4/decision-service.ts` conserva otra implementación de ambas operaciones que las rutas no usan; su retiro o reemplazo queda por acordar con S4. | [Coordinación](../openspec/changes/coordinate-material-shortage/design.md) |
| S5 · Control y registro | Recibe eventos de todos y propone registrar las invocaciones de herramientas del agente en `AuditEventRecord` (`schema.prisma`, sin modelo separado todavía; `auditLogResponseSchema` valida el evento genérico en `v1.1.schemas.ts`). Al aplicar, verifica pausa, revisión y viabilidad en la operación que guarda plan, reservas, registro y aviso interno (`notificar_usuarios`). Deduplica por evento y propuesta. La vista de administración usa `GET /api/audit-log`, que adapta `auditLogResponseSchema` en [admin.schemas.ts](../packages/app-web/src/lib/contracts/admin.schemas.ts) con `workName` (`Work`) y `actors` (`WorkActor`) sobre `AuditEventRecord`, y `POST /api/agent/control` con `{ action, reason }`, que cambia `Work.agentPaused` y agrega un evento `control` en la misma transacción. Repetir el estado actual responde 409 sin evento. Ambas rutas exigen administrador de la obra y llaman a `packages/agent/src/orquestador`. El historial acepta la categoría `aviso` en el contrato v1.1 y en `v1.1.schemas.ts` porque el aviso de S1 por despacho sin confirmar ya la guarda. Los eventos nuevos usan la hora simulada de la obra: último instante registrado más un minuto. El acuerdo de ambas rutas con S5 sigue pendiente. | [Persistencia](../openspec/changes/coordinate-material-shortage/design.md) |
| S6 · Recepción anunciada | Comunica el aviso a S1 y bodega. S2 y S6 deduplican por tipo, obra, partida, material y revisión. | [Vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/design.md) |
| S7 · Parte diario | `DailyProgressReport` y `DailyProgressEntry` persisten un parte por obra y jornada, autor y líneas por asignación. `POST /api/progress` valida entrada y salida en `progress.schemas.ts` (incluyendo `plannedToDate`, `plannedProgress` y `expectedConsumptionRemaining`); el servicio vuelve a validar sesión/rol, obra, jornada y referencias y registra `AuditEventRecord` en `category: "control"` con evidencia v1.1 completa. `reviewDailyProgressDeadline` (en `POST /api/reviews` y `POST /api/worksite/review`) emite un único aviso deduplicado en `InternalNotice` (`recordatorio_parte_diario` → `daily_report_missing` en `/api/inbox`) tras `dailyReportDeadline` sin parte, conservando avance desconocido en `null`, respetando cero explícito y registrando bloqueo en pausa (`HU-12`). S1 recibe los campos de avance del contrato v1.1, que no persiste el parte. El parte no mueve inventario ni reasigna el saldo. | [Vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/design.md), [Avance](../openspec/changes/record-daily-progress/design.md) |

**Parámetros por confirmar.** En la [sección 0](DEFINICION-FUNCIONAL.md#0-decisiones-del-equipo), P1–P4 identifican los bloques de jornada, la recepción sin hora, el plazo del aviso y la hora de cierre del parte. Los valores del ensayo son provisionales. El contrato propone hora local de `America/Santiago` e instantes con zona.
