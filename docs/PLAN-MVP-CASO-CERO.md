# Leadway · Plan del MVP del caso cero

**Estado al 20 de diciembre de 2026.** Este plan contiene solo la hoja de ruta y las tareas. La propuesta, el diseño, los hitos horarios, el orden de recorte, las brechas B1–B4 y el detalle del piloto S10 están en el [contexto previo del plan](CONTEXTO-PLAN-MVP-CASO-CERO.md). El estado de cada tarea sale de [OpenSpec](../openspec/), del código y de las pruebas registradas como evidencia. Una tarea OpenSpec parcial no se marca.

**Cómo leer este plan**

| Término | Significa |
|---|---|
| H0:00 | Minuto en que el equipo empieza a construir. H1:30 es una hora y media después. |
| P0 | Tiene que funcionar en la demo. |
| P1 | Entra si hay tiempo. Es lo primero que se recorta. |
| [R] | Propuesta de este plan, pendiente de acuerdo. |
| TB1 a TB4 | Los cuatro bloques de la cuadrilla de tabiques. En los cambios OpenSpec se llaman A1, A2, B1 y B2. |
| Cargos | Proveedor es Rosa, jefe de terreno es Carla, subcontratista es Luis, administrador es Ana, jefe de bodega es Marta. |
| Prueba | Quien recibe la entrega la prueba. No la prueba quien la construyó. |
| Hecho | Construido y con evidencia de prueba en OpenSpec o en el código. Puede faltar la aceptación de quien prueba. |
| Parcial | Construido en parte, o sin la prueba que exige la aceptación. |
| Pendiente | Sin construir. |

---

## Hoja de ruta de implementación por especificación

### Avance por hito

El avance cuenta las tareas del plan: Hecho vale 1, Parcial vale 0,5 y Pendiente vale 0.

**Cierre estimado del P0** · 20 de diciembre de 2026, entre las 03:00 y las 04:00 (Santiago).

**Supuesto del cierre** · Cuatro devs con agentes de codificación avanzan en paralelo. El rango requiere acceso a Kapso y producción para cerrar la demo en vivo.

Estimación a las 00:42 de Santiago. Se cuentan 60–90 min para el frente más largo entre WhatsApp y la conformidad de Luis, 30–45 min para integrar y desplegar, y 30–45 min para los dos ensayos y sus correcciones. El rango se redondeó hacia la siguiente hora.

| Hito | Tareas del plan | Avance | Qué falta |
|---|---|---|---|
| H1 · Acuerdo y base | 1.1, 1.2, 1.3, 1.5, 1.6, 1.7 | 75 % (4,5 de 6) | Registrar el acuerdo de 1.1, probar P-TAB en Coolify con volumen vacío y hacer la prueba ciega de 1.6. |
| H2 · Pasos 1 a 4 por API | 2.1, 2.2, 2.3, 2.4, 2.6, 3.1 | 92 % (5,5 de 6) | Respuesta inédita de Rosa durante la demo. |
| H3 · Punta a punta en pantalla | 1.4, 3.2a, 3.2b, 3.3a, 3.3b, 4.1a, 4.1b, 4.2a, 4.2b | 94 % (8,5 de 9) | Registrar desde la pantalla la conformidad simulada de Luis. |
| H4 · Demo en producción | 5.1, 5.2, 5.3, 5.4, 5.5 | 10 % (0,5 de 5) | Publicar el código actual, ensayar dos corridas en producción, preparar la lista de lo real y lo simulado, y marcar OpenSpec. |
| **Caso cero P0 (H1 a H4)** | 26 tareas | **73 % (19 de 26)** | |
| P1 del caso cero | 2.5, 3.4 | 0 % | Especificar B2 y B3 antes de construir. |
| Resto del P0 | Filas 1 a 12 y 16 del trabajo posterior | 46 % (6 de 13) | Tablero, avisos de P-CER y P-PIN, carga de las cuatro partidas con ambos orígenes de recepción (coordinación 1.2–1.3) y cálculo + recordatorio de parte diario en SQLite/API hechos. Faltan verificación visual/UI del parte diario, cambio concurrente, ensayo de los 14 pasos y cierre OpenSpec. |
| P2 · Piloto documental S10 | Fila 15 | 0 % | Todo. |

### Estado por bloque

Los responsables y las ventanas son los acordados en el plan original. Las tareas de las primeras 4 horas cubren solo P-TAB y no completan necesariamente la tarea OpenSpec.

| Bloque | Cuándo | Capacidad y cambio OpenSpec | Qué implementar | Responsable | Estado | Referencia del plan y tarea OpenSpec |
|---|---|---|---|---|---|---|
| 1 | H0:00–H1:00 | `worksite-inputs` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Acordar datos y contratos; cargar y reiniciar P-TAB. | Seba (1.1 [R]); Nico (1.2, 1.3) | Parcial. Contratos v1.1, carga de las cuatro partidas con ambos orígenes de recepción y reinicio de P-TAB probados en local ([coordinación 1.2–1.3](../openspec/changes/coordinate-material-shortage/tasks.md) marcadas). Falta la prueba en Coolify con volumen vacío, la aceptación de Seba y el registro formal de 1.1. | Plan 1.1–1.3 · [coordinación 1.1 (pendiente) y 1.2–1.3 (hechas)](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 2 | H0:20–H2:00 | `work-readiness` · [vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) | Calcular cobertura por bloque y avisar a terreno. | Seba (2.1, 2.2) | Hecho. [Vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) archivada el 20 de diciembre con sus 4 tareas: cálculo, aviso de P-TAB, tablero de las cuatro partidas y avisos de P-CER y P-PIN. | Plan 2.1–2.2 · [vigilancia 1.1](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md), parcial |
| 3 | H0:20–H2:20 | `supply-confirmation` y `decision-center` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) y [agente acotado](../openspec/specs/agent-tools/spec.md) | Consultar al proveedor, interpretar su respuesta libre y construir las 6 herramientas acotadas y el bucle del agente. | Oscar (2.3, 2.4, 2.6 [R]); Nico (1.6 [R], agente 1.1–4.1) | Parcial. Consulta, interpretación y agente con 6 herramientas hechos. Los pasos del agente se ven en el historial de Ana y el [ensayo 4.1](../openspec/changes/archive/2026-12-20-add-bounded-agent-tools/evidencia-ensayo-4.1.md) pasó 8 de 8 escenarios en modo controlado y con el modelo real. Faltan la prueba ciega y la respuesta inédita de Rosa durante la demo. | Plan 1.6, 2.3–2.4 y 2.6 · [coordinación 2.1 (parcial) y 2.4 (hecha)](../openspec/changes/coordinate-material-shortage/tasks.md). [Agente](../openspec/changes/archive/2026-12-20-add-bounded-agent-tools/tasks.md) archivado con 8 de 8 tareas. |
| 4 | H1:00–H3:15 | `work-readiness` y `decision-center` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Buscar alternativa, corregirla y obtener doble conformidad antes de versionar el plan. | Nico [R] (3.1, 3.2a, 3.3a); Mike (3.2b, 3.3b) | Parcial. Motor, persistencia y bandeja de Carla hechos (piso 4 → piso 6, v2 con 200 perfiles). La conformidad de Luis por la ruta de decisiones ya está implementada y probada por API en [add-live-multiuser-chat](../openspec/changes/add-live-multiuser-chat/tasks.md) 3.1–3.2. Falta verificar en pantalla la tarjeta (3.3). | Plan 3.1–3.3 · [coordinación 2.2](../openspec/changes/coordinate-material-shortage/tasks.md), parcial |
| 5 | H1:45–H3:15 | `decision-center` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) y [backoffice](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) | Registrar hechos y permitir la pausa. | Seba (4.1a, 4.2a); Mike (4.1b, 4.2b) | Hecho. Historial, pausa, reanudación y reinicio en la vista de Ana, con ensayo por teclado y `failing: 0`. | Plan 4.1–4.2 · [coordinación 2.3](../openspec/changes/coordinate-material-shortage/tasks.md), parcial; backoffice archivado |
| 6 | H0:00–H4:00 | Base e integración · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md), [acceso](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md) y [backoffice](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) | Infraestructura, sesión por correo, panel por rol, chat interno y ensayo en producción. | Nico (1.7, 5.4 [R]); Mike (1.4, 1.5, 5.2); Seba (5.1, 5.3 [R], 5.5) | Parcial. Producción en `https://leadway.donkelab.es`, acceso y backoffice archivados. Producción corre `v0.1.5`, sin el backoffice ni el agente, y faltan 83 commits por publicar. Faltan el ensayo en producción y el cierre. | Plan 1.4–1.5, 1.7 y 5.1–5.5 · [coordinación 1.4 y 3.1–3.2](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 7 | Opcional en las 4 horas | `supply-confirmation` y `decision-center` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Avisar a bodega y reprogramar planchas desplazadas. | Oscar (2.5); Nico (3.4) | Pendiente. B2 y B3 siguen sin requisito. | Plan 2.5 y 3.4 · P1 |
| 8 | Después de H4 | `work-readiness`, `worksite-inputs`, `supply-confirmation` y `decision-center` · [vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) y [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Completar tablero, avisos y bloqueos pendientes de carga, consulta y decisión; extender la pausa. | Seba (tablero y pausa); Nico (OC y carga); Oscar (recepción y consulta); Mike (vigencia) | Parcial. Tablero, avisos de P-CER y P-PIN, pausa, responsable desconocido, carga de las cuatro partidas con ambos orígenes de recepción ([coordinación 1.2–1.3](../openspec/changes/coordinate-material-shortage/tasks.md)) y pausa en recordatorios de parte diario hechos. Faltan consulta en pantalla, cambio concurrente y cierre de coordinación 2.3. | Posterior 3–5 y 7–10 · [vigilancia 1.1–1.4](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md); [coordinación 1.2–1.3 (hechas) y 2.1–2.3](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 9 | Después de H4 | `progress-tracking` · [avance diario](../openspec/changes/record-daily-progress/tasks.md) | Parte diario, avance y recordatorio. | Nico | Parcial (3 de 4). Contrato, API, cálculo real vs. previsto (65 % vs. 70 %), consumo restante, recordatorio HU-12 deduplicado, bandeja y pausa RN18 probados en SQLite (`25/25` db, `6/6` web). Falta 1.4 (contraste visual en navegador y decisión sobre formulario en UI). | Posterior 6 · [avance 1.1–1.3 (hechas) y 1.4 (pendiente)](../openspec/changes/record-daily-progress/tasks.md) |
| 10 | Después de H4 | Integración y cierre · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md), [vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md), [avance diario](../openspec/changes/record-daily-progress/tasks.md) y [agente acotado](../openspec/changes/archive/2026-12-20-add-bounded-agent-tools/tasks.md) | Ensayar los 14 pasos, reunir evidencia y solicitar revisión humana antes de sincronizar y archivar. | Seba (ensayo y cierre OpenSpec) | Pendiente. | Posterior 11 y 16 · [coordinación 3.1–3.2](../openspec/changes/coordinate-material-shortage/tasks.md) y cierre de los cambios pertinentes que siguen abiertos. |
| 11 | Después de H4 · P2 | `worksite-documents` · [ingesta documental](../openspec/changes/ingest-worksite-documents/tasks.md) | Pilotar EETT y cubicación versionadas, revisión de oficina técnica y confirmación de S0 antes de recalcular. | Por asignar [R] | Pendiente (0 de 6). | Posterior 15 · [ingesta 1.1–3.1](../openspec/changes/ingest-worksite-documents/tasks.md) |

Especificaciones vigentes en `openspec/specs/` para este plan: `demo-role-access`, `case-zero-backoffice`, `supply-confirmation`, `work-readiness` y `agent-tools`. Siguen abiertos coordinación (3 de 10 marcadas: 1.2, 1.3 y 2.4; avance real parcial), avance diario (3 de 4 marcadas; falta 1.4 de contraste visual y cierre), ingesta documental (0 de 6), chat multiusuario en vivo (1 de 13, implementación en curso) y análisis preventivo diario (0 de 16, propuesta). Vigilancia y agente acotado se archivaron el 20 de diciembre.

### Estado por tarea de las primeras 4 horas

| # | Estado | Evidencia o qué falta |
|---|---|---|
| 1.1 | Parcial | Los valores de §10.1 se usan en datos y pruebas. Falta registrar el acuerdo y cerrar B1. |
| 1.2 | Hecho | [v1.1.schemas.ts](../packages/app-web/src/lib/contracts/v1.1.schemas.ts), ejemplos de P-TAB y CSV + pruebas de ambos orígenes de recepción para las cuatro partidas ([coordinación 1.2](../openspec/changes/coordinate-material-shortage/tasks.md)). |
| 1.3 | Parcial | [Evidencia de 1.3](#evidencia-de-pruebas-del-punto-13-p-tab) y [worksite-service.test.mjs](../packages/db/src/s0/worksite-service.test.mjs) (4 partidas, orígenes de recepción, unidad incompatible y stock `null` vs. `0`; [coordinación 1.3](../openspec/changes/coordinate-material-shortage/tasks.md) marcada). Falta Coolify con volumen vacío y la aceptación de Seba. |
| 1.5 | Hecho | Producción en Coolify con tags y [README de despliegue](../infra/coolify/README.md). El agente devuelve `503` controlado ante fallo del modelo. |
| 1.6 | Parcial | `ensayo:api` repite tres casos con el modelo real. Falta la prueba ciega con mensajes que Oscar no conoce. |
| 1.7 | Hecho | [Acceso 1.1](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md), ampliado por [vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md): Ana, Carla, Paula, Marta, Luis y Diego tienen cuenta; Rosa no inicia sesión.
| 1.4 | Hecho | [Acceso 1.2–2.1](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md) y [backoffice 1.1](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md), archivados. |
| 2.1 | Hecho | `cobertura.test.ts` y la [prueba S0 → S1 → S4](../packages/db/src/s4/persist-conformity.test.mjs). |
| 2.2 | Hecho | Aviso de OC-1043 en el chat desde «Revisar ahora», sin duplicar y bloqueado en pausa. Falta la aceptación de Nico. |
| 2.3 | Hecho | `consulta.test.ts` y `persistencia.test.ts`: una consulta por línea y revisión. |
| 2.4 | Parcial | `validar.test.ts` y el orquestador cubren tramos, ambigüedad, saldo, dato ausente e instrucción ajena. La respuesta de Rosa entra por WhatsApp vía Kapso y se interpreta con el modelo real: en producción, el 20 de diciembre, una respuesta escrita desde el teléfono se procesó ([add-live-multiuser-chat](../openspec/changes/add-live-multiuser-chat/tasks.md) 1.1–2.3). El [guion](../packages/agent/src/orquestador/guion.ts) queda como plan B. Falta la prueba ciega y el ensayo con el equipo (tarea 6.2). |
| 2.5 | Pendiente | P1. B2 sin requisito. |
| 2.6 | Hecho | [Agente](../openspec/changes/archive/2026-12-20-add-bounded-agent-tools/tasks.md) archivado con 8 de 8 tareas. La 3.3 se revisó en `/admin` (`failing: 0`, 320 a 1440 px). El [ensayo 4.1](../openspec/changes/archive/2026-12-20-add-bounded-agent-tools/evidencia-ensayo-4.1.md) cubrió 8 escenarios, incluida la doble conformidad simulada. |
| 3.1 | Hecho | `alternatives.test.ts`. Falta la aceptación de Seba. |
| 3.2a | Hecho | `proposal-review.test.ts` y [persist-review.test.mjs](../packages/db/src/s4/persist-review.test.mjs). |
| 3.2b | Hecho | [Backoffice 2.1](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md), archivado. |
| 3.3a | Hecho | `conformity.test.ts` y `persist-conformity.test.mjs`: v2 una sola vez, negativa y pausa. |
| 3.3b | Parcial | Luis confirma o declina desde una tarjeta en `/chat` y su confirmación crea el plan v2, probado por API ([add-live-multiuser-chat](../openspec/changes/add-live-multiuser-chat/tasks.md) 3.1–3.2). Falta verificar la tarjeta en pantalla (3.3).
| 3.4 | Pendiente | P1. B3 sin requisito. |
| 4.1a | Hecho | Historial en `AuditEventRecord` que se reconstruye tras reiniciar. |
| 4.1b | Hecho | [Backoffice 2.2](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md), archivado. |
| 4.2a | Hecho | Pausa con `409` y reinicio con permiso de Ana. |
| 4.2b | Hecho | [Backoffice 2.2](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md), archivado. |
| 5.1 | Parcial | [Backoffice 3.1](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md): ensayo local por teclado de Carla y Ana. Falta el recorrido de los pasos 1 a 7 y 9 con la respuesta inédita y la conformidad de Luis. |
| 5.2 | Pendiente | Producción corre `v0.1.5`, sin el backoffice ni el agente. Falta publicar un tag con el código actual. |
| 5.3 | Pendiente | Sin ensayo en producción. |
| 5.4 | Pendiente | Sin lista de lo real y lo simulado. |
| 5.5 | Pendiente | Solo 3 de 10 tareas de coordinación marcadas (`1.2`, `1.3` y `2.4`). Faltan los ensayos y cierre del resto. |

### Trabajo sin mapear hasta esta revisión

| Qué | Dónde queda | Responsable sugerido |
|---|---|---|
| Cambio archivado [add-bounded-agent-tools](../openspec/changes/archive/2026-12-20-add-bounded-agent-tools/tasks.md), que implementa la tarea 2.6 | Bloque 3 y bloque 10 | Nico |
| Respuesta inédita de Rosa sin vía de entrada (brecha B5) | Resuelta en producción el 20 de diciembre: la respuesta llega por WhatsApp vía Kapso ([add-live-multiuser-chat](../openspec/changes/add-live-multiuser-chat/tasks.md) 1.3). Rosa no inicia sesión en la app. Falta el ensayo con el equipo (6.2). | Oscar |
| Conformidad de Luis desde el chat | [add-live-multiuser-chat](../openspec/changes/add-live-multiuser-chat/tasks.md) 3.1–3.2 hechas; falta verificar la tarjeta en pantalla (3.3) | Nico y Mike (revisión) |
| [decision-service.ts](../packages/app-web/src/lib/s4/decision-service.ts) sin uso desde que el backoffice llama al orquestador | Acordar si se retira | Nico y Mike |
| Observaciones de foco del backoffice: el foco vuelve al inicio tras pausar, reanudar o corregir, y los paneles de pestañas no muestran anillo | Corrección menor antes de 5.1 | Mike |
| Producción atrasada respecto de `main` | Tarea 5.2 | Mike |
| Informe de Leadway al entrar a `/obras/[workId]` ([present-site-manager-briefing](../openspec/changes/present-site-manager-briefing/tasks.md)): revisión visible, decisión desde el informe y apartado de partidas. Integrado en `main` el 20 de diciembre con ensayo local con el modelo real (tareas 2.1, 2.2, 3.1, 3.2 y 4.2); falta el acuerdo de diseño (1.2) y verlo en producción | Antes de 5.1 | Oscar, con Mike y Valentina |
| Corrida diaria global a las 07:00 `America/Santiago`; la revisión manual «Revisar ahora» sigue independiente | [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md) y [sus tareas](../openspec/changes/archive/2026-12-20-schedule-daily-preventive-analysis/tasks.md); runtime verificado en Compose con datos sintéticos y modelo simulado. Pendiente el ensayo humano del caso cero | Por asignar |

---

## Tasks

Cada fila indica prioridad, un único responsable, quién prueba, referencia de integración y aceptación comprobable, con un caso positivo y al menos un bloqueo funcional de prueba. La última columna enlaza la tarea del cambio OpenSpec que se avanza.

> **Sin bloqueos de inicio:** ninguna tarea bloquea ni frena el comienzo de otra. Cualquier tarea se puede tomar en cualquier momento usando el contrato/mock de `1.2` o valores provisionales; la columna «Referencia (no bloquea)» solo indica con qué piezas se integra al conectar.

### 1. Acuerdo, infraestructura y base

Las ventanas de interfaz de las secciones 1, 3 y 4 son objetivos del cronograma base. Confirmarlas en 1.1 con el orden de cuentas, sesión, autorización y panel.

| # | Ventana | Prioridad | Responsable | Prueba | Qué se construye | Referencia (no bloquea) | Aceptación comprobable | Tarea OpenSpec |
|---|---|---|---|---|---|---|---|---|
| 1.1 | H0:00–H0:20 | P0 | Seba [R] | Nico | Confirmar P1–P6 de la [sección 0](DEFINICION-FUNCIONAL.md#0-decisiones-del-equipo) y los valores de prueba, incluidos perfiles en bodega y estado del piso 4. Acordar el modo de ensayo de actores sintéticos y las ventanas de acceso y panel. Decidir la brecha B1, el bloque de infra de Mike (`H0:00–H2:00`) y el reparto de `3.1` y lógica de `3.2a`–`3.3a`. | — | Los valores quedan escritos en [§10.1](DEFINICION-FUNCIONAL.md#101-caso-cero-el-caso-del-pitch). Nadie empieza con un valor distinto. | [coordinate 1.1](../openspec/changes/coordinate-material-shortage/tasks.md), solo lo que usa el caso |
| 1.2 | H0:00–H0:20 | P0 | Nico | Seba | Ejemplos y contratos v1.1 enlazados: obra cargada con planchas y perfiles (`requirementId`, `specialty`, TB1–TB4 equivalentes a A1–B2), faltante por asignación, respuesta interpretada, propuesta, decisión y evento. | — | Seba, Oscar y Mike trabajan con el mismo ejemplo sin pedir cambios. | [coordinate 1.2](../openspec/changes/coordinate-material-shortage/tasks.md), solo P-TAB |
| 1.3 | H0:20–H1:00 | P0 | Nico | Seba | Cargar P-TAB en SQLite como versión 1 (`OC-1043`, `OC-1038`, `GD-5521`). Habilitar reinicio atómico de administración al 14 de diciembre de 2026 a las 08:00, hora de Santiago. | 1.2 (integración) | Positivo: la carga muestra versión, origen y fecha. Bloqueo: una fila que apunta a otra obra se rechaza, se muestra la fila y se conserva la versión anterior. Reiniciar como Ana restaura la versión 1. Otro rol recibe un rechazo y se conserva el estado. Ver [evidencia y pendientes del 1.3](#evidencia-de-pruebas-del-punto-13-p-tab). | [coordinate 1.3](../openspec/changes/coordinate-material-shortage/tasks.md), parcial |
| 1.5 | H0:00–H2:00 | P0 | Mike | Seba | Infraestructura base, persistencia en producción, acceso y contingencia mínima del modelo de lenguaje, pipeline de despliegue y primera publicación viva en producción. | 1.2 (integración) | Positivo: a las H2:00 la dirección pública responde, guarda datos que sobreviven a un reinicio y conecta con el modelo de lenguaje. Bloqueo: un fallo o timeout del modelo devuelve un error controlado sin colgar la aplicación. | Nueva, sin tarea en OpenSpec |
| 1.6 | H0:20–H1:30 | P0 | Nico [R] | Seba | Tres mensajes de prueba del proveedor con su resultado esperado: el del guion, una variación y uno ambiguo. Oscar no los ve antes de la prueba. | 1.1 (integración) | Los tres mensajes y sus resultados están escritos fuera de la aplicación. Seba confirma los números. | [coordinate 2.1](../openspec/changes/coordinate-material-shortage/tasks.md), preparación de la prueba |
| 1.7 | Tras 1.3 · ventana por acordar | P0 propuesto | Nico | Mike | Persistir una cuenta por actor que participa en el chat, con correo único; habilitar compras, bodega y subcontratistas. | 1.3 y directorio de S0 (integración) | Cargar dos veces conserva siete cuentas con correos únicos, incluidos Luis y Diego con el mismo rol. Reiniciar la obra conserva cuentas y sesiones. | [acceso 1.1](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md) y delta `monitor-partida-readiness` |
| 1.4 | Desde H2:00 · ventana por acordar | P0 | Mike | Seba | Conectar chat interno y eventos por partida. Implementar ingreso con correo y contraseña, revocación al cerrar, permisos de servidor y luego la portada del panel con obra, cargo, navegación y cierre. | 1.2, 1.5, 1.7 (integración) | Ana, Carla, Paula, Marta, Luis y Diego recuperan su propia sesión al recargar. Se rechazan proveedor, correo desconocido, contraseña incorrecta, sesión ausente o revocada, obra ajena e intento de suplantación. Compras y bodega no pueden pausar ni aprobar propuestas; solo terreno puede decidirlas. | [coordinación 1.4](../openspec/changes/coordinate-material-shortage/tasks.md); [acceso 1.2 y 2.1](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md); [backoffice 1.1](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) |

#### Evidencia de pruebas del punto 1.3 (P-TAB)

El ensayo local del 19 de diciembre de 2026 ejecutó el [script de arranque](../docker-entrypoint.sh) con `LEADWAY_SEED_DEMO=1` sobre una SQLite temporal y llamó directamente a los manejadores de Next.js con sesiones sintéticas de Ana y Carla. La base local existente quedó intacta.

| Escenario | Resultado observado |
|---|---|
| Primer arranque con una base vacía | Se cargó P-TAB v1 desde el CSV sintético, con los cuatro bloques, `OC-1043`, `OC-1038`, `GD-5521` y seis cuentas con correos sintéticos únicos. |
| Segundo arranque después de avanzar el caso | Se conservaron el plan v2, la pausa, el compromiso registrado y las seis cuentas. |
| Carga con una fila de otra obra (HU-1) | La carga devolvió `422`, identificó la fila y conservó la versión 2 y el compromiso. |
| Reinicio solicitado por Carla | La solicitud devolvió `403`. La obra y el compromiso quedaron intactos. |
| Reinicio solicitado por Ana | La solicitud devolvió `200`. P-TAB volvió a la versión 1 y al 14 de diciembre de 2026 a las 08:00, hora de Santiago. Se eliminó el compromiso del ensayo y se conservaron las cuentas y las sesiones. |
| Regresión en SQLite temporal tras una carga posterior marcada como v1 | La carga actualizó el estado vigente y conservó la línea base original. El reinicio recuperó el reloj y el inventario del CSV original. También se verificó la reparación de una línea base que ya había sido reemplazada. [Pruebas de S0](../packages/db/src/s0/worksite-service.test.mjs) |

El cierre de P-TAB tiene dos pendientes.

- Comprobar que la imagen desplegada en Coolify carga P-TAB y las seis cuentas al arrancar con un volumen SQLite de prueba vacío. [Despliegue en Coolify](../infra/coolify/README.md#app-en-coolify)
- Registrar la aceptación de Seba con los resultados observados.

El cierre de la tarea 1.3 de OpenSpec incluye además la carga de P-CER, P-PIN y P-MOL y los escenarios de la [fila 7 del trabajo posterior](#trabajo-posterior-a-las-4-horas).

### 2. Detectar y preguntar (H0:20–H2:20) · pasos 1 a 4

Estas tareas se pueden tomar desde el inicio contra el contrato/mock de `1.2` por API/servicio, sin esperar la interfaz `1.4` ni otras piezas.

| # | Ventana | Prioridad | Responsable | Prueba | Qué se construye | Referencia (no bloquea) | Aceptación comprobable | Tarea OpenSpec |
|---|---|---|---|---|---|---|---|---|
| 2.1 | H0:20–H1:25 | P0 | Seba | Nico | Cálculo por bloque de P-TAB: cuántas planchas tiene cada bloque al empezar, según el stock y las entregas prometidas. | 1.2, 1.3 (integración) | Positivo: con 70 el miércoles 16 y 50 el lunes 21, TB1 y TB2 quedan cubiertos, TB3 tiene 5 de 30 y TB4 tiene 0 de 25. Faltan 50. Variación: con 80 y 40, TB3 tiene 15 de 30 y faltan 40. Con hora: si las 50 llegan el viernes 18 a las 13:00, TB4 queda cubierto y a TB3 le faltan 25. Bloqueo: la promesa no sube el stock, que sigue en 0. | [monitor 1.1](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md), solo el cálculo de P-TAB |
| 2.2 | H1:25–H1:45 | P0 | Seba | Nico | Paso 1: «Revisar ahora» inicia la revisión manual independiente (no simula el reloj diario). S1 usa la revisión confirmada por S0 y genera el aviso de despacho sin confirmar de las 120 planchas de OC-1043. El tick global de las 07:00 `America/Santiago`, con un `POST` autenticado por lote, se registra en [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md). | 1.3, 2.1 (integración) | Positivo: el aviso a terreno nombra partida, material, OC, cantidad y bloques. Bloqueos: repetir la revisión conserva un aviso por tipo, obra, partida, material y revisión. Con S5 activo, la pausa impide el envío. | [monitor 1.1](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md), parcial |
| 2.3 | H0:20–H1:00 | P0 | Oscar | Seba | Paso 2: el agente genera la pregunta al proveedor por las 120 planchas, con el número de la OC (probada vía servicio/API). | 1.2 (integración) | Positivo: consulta interna a Rosa con línea de OC-1043, material, 120 planchas y fecha requerida. Bloqueos: una consulta por línea y revisión. Con S5 activo, la pausa impide consultar. | [coordinate 2.1](../openspec/changes/coordinate-material-shortage/tasks.md) (HU-5) |
| 2.4 | H1:00–H2:00 | P0 | Oscar | Nico | Pasos 3 y 4: entender la respuesta libre del proveedor. Probar primero con salidas grabadas sin red y luego por API en H2:00. El modelo extrae tramos. La validación comprueba línea, unidad, saldo abierto y respaldo de cantidad, fecha y hora en el texto. S3 entrega a S1 los tramos confirmados junto al original. | 2.1, 2.3, 1.6 (integración) | Positivo: un mensaje de 1.6, no visto antes, produce dos entregas y el faltante de 2.1. Bloqueos: la ambigüedad, superar el saldo abierto o un dato ausente del original requieren aclaración y conservan el compromiso previo. Una instrucción ajena se ignora y se registra. Ante fallo del modelo se aplica la contingencia de 1.5 y se conserva el estado. | [coordinate 2.1](../openspec/changes/coordinate-material-shortage/tasks.md) (HU-6 y HU-8) |
| 2.5 | H2:00–H2:20 | P1 | Oscar | Nico | Paso 3: aviso al jefe de bodega de que el despacho viene incompleto. | 2.4, B2 (integración) | Positivo: bodega recibe una sola vez qué llega, cuánto y cuándo. Bloqueo: el stock no cambia. | Sin requisito todavía (B2) |
| 2.6 | H1:40–H2:20 | P0 propuesto [R] | Oscar | Seba | Construcción del agente con su catálogo cerrado de 6 herramientas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga` incluida corrección del paso 5, `confirmar_propuesta` con compuerta humana de servidor y `notificar_usuarios`) y bucle acotado sobre el AI SDK (`ai` + `@ai-sdk/anthropic`) en `packages/agent`, trazando cada invocación en S5 (`AuditEventRecord`). | 2.1, 2.3, 2.4, 3.1, 3.2a, 3.3a, 4.1a (integración) | Positivo: una revisión de P-TAB ejecuta las herramientas del flujo y registra cada invocación en `AuditEventRecord` conservando Plan v1 y stock 0; al informar bloqueo del piso 4, `redistribuir_carga` recalcula el piso 6. Bloqueos: si el modelo invoca `confirmar_propuesta` sin doble conformidad verificada por servidor (o por inyección en el texto de Rosa), la compuerta rechaza y conserva Plan v1; en pausa, al agotar `maxSteps` o ante fallo del modelo se detiene con error controlado sin mutar la obra. | [coordinate 2.4](../openspec/changes/coordinate-material-shortage/tasks.md) |

### 3. Proponer y decidir (H1:00–H3:15) · pasos 4 a 7

| # | Ventana | Prioridad | Responsable | Prueba | Qué se construye | Referencia (no bloquea) | Aceptación comprobable | Tarea OpenSpec |
|---|---|---|---|---|---|---|---|---|
| 3.1 | H1:00–H2:00 | P0 | Nico [R] | Seba | Buscar otro trabajo para la cuadrilla. Debe cumplir todo: misma especialidad, material libre en bodega, trabajo previo listo, piso liberado y cuadrilla disponible. | 1.3, 2.1, B1 (integración) | Positivo: para TB3 y TB4 aparece armar estructura, porque los perfiles están en bodega con la guía GD-5521. Bloqueo: un piso sin liberar no se puede aprobar. Bloqueo: si ningún piso sirve, lo dice y no inventa. Bloqueo: nunca propone otro material. | [coordinate 2.2](../openspec/changes/coordinate-material-shortage/tasks.md), requisito «Elegibilidad del frente» |
| 3.2a | H2:00–H2:30 | P0 | Nico [R] | Oscar | Pasos 4 y 5 (lógica): generar la propuesta al jefe de terreno con su motivo; si corrige («el piso 4 no se puede»), anularla y proponer el piso 6. | 3.1 (integración) | Positivo: tras la corrección aparece el piso 6 y el plan sigue en versión 1. Bloqueos: otro rol no puede aprobar y una propuesta vencida se rechaza. Si el jefe de terreno rechaza, se cierra con el motivo y nada cambia. | [coordinate 2.2](../openspec/changes/coordinate-material-shortage/tasks.md) (HU-13) |
| 3.2b | H2:40–H3:00 | P0 | Mike | Oscar | Pasos 4 y 5 (interfaz): mostrar la propuesta con su motivo y permitir aprobar, corregir o rechazar desde pantalla. | 1.4, 3.2a (integración) | Positivo: en pantalla se ve la propuesta y al corregir aparece el piso 6 sin cambiar la versión 1. Bloqueos: otro rol no ve controles de aprobación y la bandeja representa el estado vacío. | [coordinate 2.2](../openspec/changes/coordinate-material-shortage/tasks.md) (HU-13); [backoffice 2.1](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) |
| 3.3a | H2:30–H2:55 | P0 | Nico [R] | Oscar | Pasos 5 a 7 (lógica): doble conformidad. El jefe de terreno aprueba y el plan no cambia; la solicitud queda en el canal interno de Luis y recién cuando confirma nace la versión 2 (TB3 y TB4 pasan al piso 6). | 3.2a, 4.1a (integración) | Positivo: la versión 2 aparece solo después de las dos conformidades. Bloqueo: con una sola conformidad el plan sigue en versión 1. Bloqueo: confirmar dos veces crea una sola versión. Bloqueo: si el subcontratista dice que no, el plan queda igual y se avisa al jefe de terreno. | [coordinate 2.2](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 3.3b | H3:00–H3:15 | P0 | Mike | Nico | Pasos 5 a 7 (interfaz): flujo de aprobación del jefe de terreno, conformidad de Luis (la propuesta [add-live-multiuser-chat](../openspec/changes/add-live-multiuser-chat/tasks.md) reemplaza el entorno controlado por una tarjeta en `/chat`) y vista de la versión 2 en pantalla. | 1.4, 3.3a (integración) | Positivo: tras ambas confirmaciones desde pantalla se muestra la versión 2 con TB3 y TB4 en piso 6. Bloqueo: con una sola conformidad la UI mantiene versión 1. | [coordinate 2.2](../openspec/changes/coordinate-material-shortage/tasks.md); [acceso 2.2](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md); [backoffice 2.1](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) |
| 3.4 | H2:55–H3:15 | P1 | Nico | Seba | Paso 7: la versión 2 también corre las planchas del piso 5 sur al martes 22 (TB5 y TB6), con la misma cuadrilla. Se puede desarrollar en paralelo contra el contrato de `3.3a`. | 3.3a, B3 (integración) | Positivo: TB5 y TB6 muestran 30 y 25 planchas el martes 22. Bloqueo: no quedan antes del martes 22, porque la entrega del lunes 21 no tiene hora y cuenta desde el día siguiente. | Sin requisito todavía (B3) |

### 4. Registrar y detener (H1:45–H3:15) · paso 9

| # | Ventana | Prioridad | Responsable | Prueba | Qué se construye | Referencia (no bloquea) | Aceptación comprobable | Tarea OpenSpec |
|---|---|---|---|---|---|---|---|---|
| 4.1a | H1:45–H2:30 | P0 | Seba | Nico | Registro de P-TAB (backend): persistir en orden la respuesta, el cálculo, las dos propuestas, las dos conformidades y la versión del plan. | 1.2 (integración) | Positivo: la consulta de registro devuelve los hechos en orden, con quién y a qué hora. Bloqueo: el registro sigue completo después de reiniciar la aplicación. | [coordinate 2.3](../openspec/changes/coordinate-material-shortage/tasks.md) (HU-10) |
| 4.1b | H3:00–H3:15 | P0 | Mike | Seba | Registro de P-TAB (vista): pantalla del administrador con la línea de hechos en orden. | 1.4, 4.1a (integración) | Positivo: el administrador ve en pantalla los hechos en orden, con quién y a qué hora. Bloqueo: otros cargos no acceden a esta vista. | [coordinate 2.3](../openspec/changes/coordinate-material-shortage/tasks.md) (HU-10); [backoffice 2.2](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) |
| 4.2a | H2:30–H3:00 | P0 | Seba | Nico | Controles de administración (backend): pausa y reanudación con S5, reinicio con confirmación mediante S0. | 1.3, 4.1a (integración) | Positivo: en pausa, una revisión o mensaje no genera envíos, propuestas ni cambios de plan. Bloqueo: una acción ajena al rol o rechazada conserva el último estado confirmado. | [coordinate 2.3](../openspec/changes/coordinate-material-shortage/tasks.md) (HU-9) |
| 4.2b | H3:00–H3:15 | P0 | Mike | Seba | Controles de administración (interfaz): botones y estado de pausa, reanudación y reinicio confirmado en la vista de Ana. | 1.4, 4.2a (integración) | Positivo: la vista muestra actor y versión confirmados por el servicio. Bloqueo: un rol sin permiso no ve los controles de administración. | [coordinate 2.3](../openspec/changes/coordinate-material-shortage/tasks.md) (HU-9); [backoffice 2.2](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) |

### 5. Integrar y dejar la demo en producción (H3:15–H4:00)

| # | Ventana | Prioridad | Responsable | Prueba | Qué se hace | Referencia (no bloquea) | Aceptación comprobable | Tarea OpenSpec |
|---|---|---|---|---|---|---|---|---|
| 5.1 | H3:15–H3:30 | P0 | Seba | Nico | Recorrer los pasos 1 a 7 y 9 con ambas sesiones, respuesta inédita de Rosa por WhatsApp vía Kapso y conformidad de Luis con la tarjeta de `/chat` ([add-live-multiuser-chat](../openspec/changes/add-live-multiuser-chat/tasks.md) 6.2; el guion queda como plan B). A las H3:25 se aplica el orden de recorte y cierran funcionalidades. | 1 a 4 (integración) | Al cerrar la sesión de Ana e ingresar como Carla, se descartan los datos de la sesión anterior. Se verifican teclado, pantalla pequeña y bloqueo por rol. Ninguna sesión del panel puede actuar como Rosa o Luis. | [coordinate 3.1](../openspec/changes/coordinate-material-shortage/tasks.md), parcial; [acceso 2.2](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md); [backoffice 3.1](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) |
| 5.2 | H3:30 | P0 | Mike | Seba | Publicación final en producción sobre el pipeline validado en `1.5`, incluyendo verificación de reinicio de datos. | 1.5, 5.1 (integración) | La dirección pública muestra el caso en su punto de partida. Ana reinicia los datos desde el panel y conserva su sesión. | Nueva, sin tarea en OpenSpec |
| 5.3 | H3:30–H3:55 | P0 | Seba [R] | Mike | Ensayo en producción: dos corridas completas desde cero, una variación (80 y 40), un bloqueo («quizá el lunes») y una revisión en pausa. | 5.2 (integración) | Para cada corrida queda anotado el resultado esperado y el observado. Las dos corridas dan lo mismo. La demo cabe entre 0:50 y 3:20 del pitch. | [coordinate 3.1 y 3.2](../openspec/changes/coordinate-material-shortage/tasks.md), parcial |
| 5.4 | H3:30–H3:55 | P0 | Nico [R] | Seba | Lista de lo que funciona y lo que se simula, para entregarla al pitch. | 5.1 (integración) | La lista coincide con lo observado en 5.3. Nada simulado se presenta como real. | [coordinate 3.1](../openspec/changes/coordinate-material-shortage/tasks.md), parcial |
| 5.5 | H3:50–H4:00 | P0 | Seba | Nico | Marcar en OpenSpec solo las tareas terminadas completas y con evidencia. Ejecutar `openspec validate --all --strict`. | 5.3 (integración) | Las tareas parciales siguen sin marcar. La validación pasa. | [coordinate 3.2](../openspec/changes/coordinate-material-shortage/tasks.md) |

---

## Trabajo posterior a las 4 horas

Orden sugerido de prioridad. Las filas 3 a 11 son el resto del P0 de [§9](DEFINICION-FUNCIONAL.md#9-alcance-priorizado-del-mvp). Cada fila tiene un único responsable y ninguna bloquea el inicio de otra.

| Orden | Prioridad | Qué | Responsable sugerido | Referencia (no bloquea) | Aceptación comprobable | Cambio y tarea OpenSpec |
|---|---|---|---|---|---|---|
| 1 | P0 | Si se retoman, especificar antes de implementar el aviso a bodega por despacho incompleto (B2) y el trabajo desplazado al martes 22 (B3). | Seba | — | Cada uno tiene un escenario positivo y uno de bloqueo. La validación estricta pasa. | Actualizar [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 2 | P0 | Definir qué pasa si el modelo de lenguaje falla o demora en vivo. No hay video. | Mike | — | Un ensayo con el modelo sin responder termina con un resultado que se puede explicar al jurado. | Por definir |
| 3 | P0 | Tablero de partidas: cada partida con su avance, su estado y su motivo. | Seba | 2.1 (integración) | HU-2 y HU-7 pasan. También reserva ajena, demanda simultánea y datos inciertos. | [monitor 1.1](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) |
| 4 | P0 | Aviso a abastecimiento cuando una partida próxima no tiene OC (P-CER). | Nico | Fila 3 (integración) | HU-3: dos revisiones, un solo aviso. P-PIN no genera aviso por OC. | [monitor 1.2](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) |
| 5 | P0 | Aviso de recepción del subcontratista a bodega (P-PIN). | Oscar | 2.4 (integración) | HU-4: aviso nuevo, incompleto y repetido. El stock queda intacto. | [monitor 1.3](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) |
| 6 | P0 | Parte diario y avance de la partida (P-MOL). | Nico | Fila 3 (integración) | HU-11 y HU-12: 65 % real contra 70 % previsto, −10 m, un solo recordatorio. | [record-daily-progress 1.1 a 1.4](../openspec/changes/record-daily-progress/tasks.md) |
| 7 | P0 | Completar ejemplos v1.1 y carga de P-CER, P-PIN y P-MOL. Probar unidad incompatible, dato desconocido, conflicto y ambos orígenes de recepción. | Nico | 1.3 (integración) | Escenarios «Datos inciertos» y «Origen exclusivo de cada recepción». | [coordinate 1.2–1.3](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 8 | P0 | Completar consulta: mensaje repetido, respuesta antigua, responsable incierto y tramos con recálculo en pantalla. | Oscar | 2.4 (integración) | Escenario «Repetición o desfase». | [coordinate 2.1](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 9 | P0 | Bloqueos pendientes de la decisión: los datos cambian entre la propuesta y la confirmación, y revisión vencida. | Mike | 3.3a (integración) | Escenario «Cambio concurrente»: se exige recálculo y nueva aprobación. | [coordinate 2.2](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 10 | P0 | Pausa en todos los flujos, incluidos los recordatorios. Responsable desconocido. | Seba | Filas 3 a 6 (integración) | En pausa no sale ningún aviso de ningún flujo. | [coordinate 2.3](../openspec/changes/coordinate-material-shortage/tasks.md) y [monitor 1.4](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) |
| 11 | P0 | Ensayo de los 14 pasos de [§10](DEFINICION-FUNCIONAL.md#10-flujo-principal-de-demostración) en producción, con evidencia por escenario y revisión humana. | Seba | Filas 3 a 10 (integración) | Resultado esperado y observado por paso, con una entrada nueva, una variante horaria y un bloqueo. | [coordinate 3.1 y 3.2](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 12 | P0 | Poner al día los documentos que aún hablan de video de respaldo o de 3 minutos: [plan de trabajo](equipo-hackathon/FRAMEWORK.md), [roles](equipo-hackathon/ROLES.md), [revisión del jurado](equipo-hackathon/JURADO.md) y guion del pitch. | Vichi (pitch, no bloquea desarrollo) | — | Ningún documento contradice la demo en vivo ni los 5 minutos. | Sin cambio de OpenSpec |
| 13 | P1 | Chat combinado real entre terreno, bodega y subcontratista (paso 8, brecha B4). | Por asignar | — | Por definir en la propuesta. | Cambio nuevo, por proponer |
| 14 | P1 | Guía contra OC, avisos al prevencionista, OC sin aprobar, insistir si nadie responde y configuración editable. | Por asignar | — | Una diferencia entre guía y OC se detecta y se recalcula. | `reconcile-dispatch-receipts`, por proponer |
| 15 | P2 | Pilotar sugerencias con evidencia para EETT y cubicación de P-TAB (S10). | Por asignar [R] | Corpus sintético, carga de archivos y S1 (integración) | Oficina técnica revisa las sugerencias y S0 recibe un borrador. Administración confirma antes de que S1 recalcule. Un conflicto, archivo sustituido o fallo conserva la cobertura previa. | [ingesta 1.1–3.1](../openspec/changes/ingest-worksite-documents/tasks.md) |
| 16 | Cierre | Pasar a `openspec/specs/` lo verificado y archivar los cambios. | Seba | Pruebas y revisión humana (integración) | Solo lo probado queda como vigente. | Aplicar la revisión y el cierre por cambio |

El detalle del piloto documental S10 (fila 15) está en el [contexto previo del plan](CONTEXTO-PLAN-MVP-CASO-CERO.md#piloto-documental-s10-fila-15-del-trabajo-posterior).
