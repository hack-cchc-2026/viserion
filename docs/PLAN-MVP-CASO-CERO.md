# Leadway · Plan del MVP del caso cero en 4 horas

**Estado:** propuesta del 19 de diciembre de 2026, pendiente de acuerdo del equipo. **Alcance:** construir el [caso cero](DEFINICION-FUNCIONAL.md#101-caso-cero-el-caso-del-pitch) de punta a punta en 4 horas de reloj, con los cuatro integrantes de desarrollo (`Nico`, `Seba`, `Mike` y `Oscar`) en paralelo, y dejarlo funcionando en producción para una demostración en vivo. Vichi queda fuera de las fases de desarrollo, acuerdos técnicos y pruebas de aceptación para no ser bloqueante, y trabaja en paralelo en producto, narrativa y pitch. Mike dedica las primeras 2 horas (`H0:00–H2:00`) a infraestructura y despliegue en producción, mientras el resto construye y prueba el núcleo por contrato/API para conectar la interfaz desde `H2:00`.

El cronograma base ordena las tareas de [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/tasks.md), [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) y [record-daily-progress](../openspec/changes/record-daily-progress/tasks.md). La revisión incorpora el acceso por sesión y el backoffice de P-TAB como P0 propuesto. El piloto documental S10 queda en P2, después de H4.

**Cómo leer este plan**

| Término | Significa |
|---|---|
| H0:00 | Minuto en que el equipo empieza a construir. H1:30 es una hora y media después. |
| P0 | Tiene que funcionar en la demo. |
| P1 | Entra si hay tiempo. Es lo primero que se recorta. |
| [R] | Propuesta de este plan, pendiente de acuerdo. |
| TB1 a TB4 | Los cuatro bloques de la cuadrilla de tabiques. En los cambios OpenSpec se llaman A1, A2, B1 y B2. |
| Cargos | El caso cero habla de cargos. En los cambios OpenSpec son personas: proveedor es Rosa, jefe de terreno es Carla, subcontratista es Luis, administrador es Ana, jefe de bodega es Marta. |
| Prueba | Quien recibe la entrega la prueba. No la prueba quien la construyó. |

### Hoja de ruta de implementación por especificación

Este resumen reúne las asignaciones existentes; no cambia el alcance ni acredita implementación. Los bloques agrupan trabajo y no son una secuencia estricta: las ventanas, prerrequisitos y orden de las tablas detalladas prevalecen. Los responsables y ventanas son propuestos y están pendientes de acuerdo. Las tareas de las primeras 4 horas cubren solo P-TAB y no completan necesariamente la tarea OpenSpec. Las tareas detalladas y sus pruebas están en [Tasks](#tasks); los números de «Plan» corresponden a esa sección y los de «Posterior» a [trabajo posterior](#trabajo-posterior-a-las-4-horas).

| Bloque | Cuándo | Capacidad y cambio OpenSpec propuesto | Qué implementar | Responsable del equipo | Referencia del plan y tarea OpenSpec |
|---|---|---|---|---|---|
| 1 | H0:00–H1:00 | `worksite-inputs` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Acordar datos y contratos; cargar y reiniciar P-TAB. | Seba (1.1 [R]); Nico (1.2, 1.3) | Plan 1.1–1.3 · [coordinación 1.1–1.3](../openspec/changes/coordinate-material-shortage/tasks.md), parcial |
| 2 | H0:20–H2:00 | `work-readiness` · [vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) | Calcular cobertura por bloque y avisar a terreno. | Seba (2.1, 2.2) | Plan 2.1–2.2 · [vigilancia 1.1](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md), parcial |
| 3 | H0:20–H2:20 | `supply-confirmation` y `decision-center` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Consultar al proveedor, interpretar su respuesta libre y construir las 6 herramientas acotadas y el bucle del agente. | Oscar (2.3, 2.4, 2.6 [R]); Nico (1.6 [R]) | Plan 1.6, 2.3–2.4 y 2.6 · [coordinación 2.1 y 2.4](../openspec/changes/coordinate-material-shortage/tasks.md), parcial |
| 4 | H1:00–H3:15 | `work-readiness` y `decision-center` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Buscar alternativa, corregirla y obtener doble conformidad antes de versionar el plan. | Nico [R] (3.1, 3.2a, 3.3a); Mike (3.2b, 3.3b) | Plan 3.1–3.3 · [coordinación 2.2](../openspec/changes/coordinate-material-shortage/tasks.md), parcial |
| 5 | H1:45–H3:15 | `decision-center` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Registrar hechos y permitir la pausa. | Seba (4.1a, 4.2a); Mike (4.1b, 4.2b) | Plan 4.1–4.2 · [coordinación 2.3](../openspec/changes/coordinate-material-shortage/tasks.md), parcial |
| 6 | H0:00–H4:00 | Base e integración · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Infraestructura, sesión por correo, panel por rol, chat interno y ensayo en producción. | Nico (1.7, 5.4 [R]); Mike (1.4, 1.5, 5.2); Seba (5.1, 5.3 [R], 5.5) | Plan 1.4–1.5, 1.7 y 5.1–5.5 · [coordinación 1.4 y 3.1–3.2](../openspec/changes/coordinate-material-shortage/tasks.md), [acceso](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md) y [backoffice](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) |
| 7 | Opcional en las 4 horas | `supply-confirmation` y `decision-center` · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Avisar a bodega y reprogramar planchas desplazadas. | Oscar (2.5); Nico (3.4) | Plan 2.5 y 3.4 · P1; B2 y B3 se acuerdan en paralelo sin bloquear inicio |
| 8 | Después de H4 | `work-readiness`, `worksite-inputs`, `supply-confirmation` y `decision-center` · [vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) y [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md) | Completar tablero, avisos y bloqueos pendientes de carga, consulta y decisión; extender la pausa. | Seba (tablero y pausa); Nico (OC y carga); Oscar (recepción y consulta); Mike (vigencia) | Posterior 3–5 y 7–10 · [vigilancia 1.1–1.4](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md); [coordinación 1.3 y 2.1–2.3](../openspec/changes/coordinate-material-shortage/tasks.md) |
| 9 | Después de H4 | `progress-tracking` · [avance diario](../openspec/changes/record-daily-progress/tasks.md) | Parte diario, avance y recordatorio. | Nico | Posterior 6 · [avance 1.1–1.4](../openspec/changes/record-daily-progress/tasks.md) |
| 10 | Después de H4 | Integración y cierre · [coordinación](../openspec/changes/coordinate-material-shortage/tasks.md), [vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) y [avance diario](../openspec/changes/record-daily-progress/tasks.md) | Ensayar los 14 pasos, reunir evidencia y solicitar revisión humana antes de sincronizar y archivar. | Seba (ensayo y cierre OpenSpec) | Posterior 11 y 16 · [coordinación 3.1–3.2](../openspec/changes/coordinate-material-shortage/tasks.md); sincronización y archivo de los tres cambios |
| 11 | Después de H4 · P2 | `worksite-documents` · [ingesta documental](../openspec/changes/ingest-worksite-documents/tasks.md) | Pilotar EETT y cubicación versionadas, revisión de oficina técnica y confirmación de S0 antes de recalcular. | Por asignar [R] | Posterior 15 · [ingesta 1.1–3.1](../openspec/changes/ingest-worksite-documents/tasks.md) |

La tabla de trabajo posterior conserva el orden completo, incluida la definición de B2/B3 y la contingencia del modelo antes de las filas 3–11, y las tareas posteriores de documentación y P1/P2. No hay especificaciones vigentes todavía: `openspec/specs/` solo contiene `.gitkeep`; los cambios enlazados son propuestas.

#### Acceso y backoffice propuestos [R]

| Prioridad | Cambio | Entrega | Encaje |
|---|---|---|---|
| P0 en extensión propuesta | [Acceso por rol](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md) y delta `monitor-partida-readiness` | Cuentas por actor con correo sintético único. Ana, Carla, Paula, Marta, Luis y Diego acceden al chat; Rosa permanece simulada. El servidor conserva permisos por acción. | Depende del directorio y el reinicio de S0. La propuesta amplía `demo-role-access`. |
| P0 archivado | [Backoffice](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) | Entrada común con obra, identidad, navegación autorizada y cierre. Bandeja y propuestas para terreno. Historial, pausa, reanudación y reinicio confirmado para administración. | Integra la parte autenticada de 1.4, 3.2–3.3 y 4.1–4.2. |

La tarea 1.4 usa la sesión para abrir la vista del rol. Para el ensayo 5.1, el equipo escribe una respuesta inédita como Rosa e ingresa la conformidad de Luis mediante un entorno de prueba controlado del dominio. Ambas intervenciones se declaran como simulaciones. El equipo debe acordar el modo de operarlas y confirmar las ventanas de acceso, panel y ensayo en 1.1.

---

## Proposal

### Why

| Tema | Contenido |
|---|---|
| Evidencia | El [README](../README.md) documenta el estado inicial del repositorio. El caso cero es lo que se cuenta en los 5 minutos del pitch. La rúbrica final da 30 % a una demostración funcional verificable ([revisión del jurado](equipo-hackathon/JURADO.md)). La demostración es en vivo, en producción y sin video de respaldo (dato entregado por Mike el 19 de diciembre de 2026). |
| Hipótesis [R] | Cuatro desarrolladores en paralelo (`Nico`, `Seba`, `Mike` y `Oscar`) pueden dejar funcionando los pasos 1 a 7 y 9 del guion en 4 horas sin depender de Vichi en el flujo técnico, si solo se construye la partida P-TAB, Mike resuelve infraestructura y despliegue en `H0:00–H2:00` y el núcleo de negocio se valida por API antes de conectar la interfaz en `H2:00–H3:15`. No está probado. |
| Capacidades | El caso usa `worksite-inputs`, `supply-confirmation`, `work-readiness` y `decision-center`. La entrada propuesta incorpora `demo-role-access` y `case-zero-backoffice`. `progress-tracking` y `worksite-documents` quedan para después de H4. |
| Exclusiones | Tablero de partidas, P-CER, P-PIN, P-MOL, parte diario y chat combinado real. Este plan reserva las primeras 2 horas de Mike para dejar lista la infraestructura y el despliegue en producción (`1.5`), pero las elecciones concretas de proveedor, alojamiento y contingencia del modelo siguen a criterio de Mike. |

### What Changes

Qué verá el público en cada paso del guion y qué queda funcionando al terminar las 4 horas.

| Paso | Qué se ve | Al terminar H4 | Tareas | Capacidad y cambio |
|---|---|---|---|---|
| 1 | La corrida global de cada día a las 07:00 (`America/Santiago`) inicia el análisis preventivo; en el caso cero se ve el aviso al jefe de terreno de que las 120 planchas del jueves y el viernes no tienen despacho confirmado. | Objetivo: BullMQ envía un `POST` autenticado por lote; la API enumera todos los `Work` y devuelve resultado por obra. «Revisar ahora» permanece como disparador manual independiente. El cambio está propuesto, pendiente de implementación y verificación. | 1.3, 2.1, 2.2 | `daily-preventive-analysis` en [schedule-daily-preventive-analysis](../openspec/changes/schedule-daily-preventive-analysis/proposal.md) y `work-readiness` en [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/proposal.md) |
| 2 | El agente pregunta al proveedor por las 120 planchas, con el número de la OC. | Funciona. | 2.3 | `supply-confirmation` en [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) |
| 3 | Alguien del equipo escribe una respuesta inédita de Rosa en el entorno controlado del dominio. El jefe de bodega recibe un aviso de despacho incompleto. | La respuesta en vivo funciona. El aviso a bodega es P1 (brecha B2). | 2.4, 2.5 | `supply-confirmation` en [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) |
| 4 | El agente muestra las dos entregas y el texto original. Calcula el faltante por bloque y propone otro trabajo para la cuadrilla. | Funciona. | 2.1, 2.4, 3.1, 3.2 | `work-readiness` en [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/proposal.md) y [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) |
| 5 | El jefe de terreno corrige. Aparece la propuesta del piso 6. Aprueba. El plan no cambia. | Funciona. | 3.2, 3.3 | `decision-center` en [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) |
| 6 | El subcontratista recibe la solicitud interna. El equipo registra en el entorno controlado la conformidad simulada de Luis por su cuadrilla. | Funciona. | 3.3 | `decision-center` en [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) |
| 7 | Plan versión 2: TB3 y TB4 pasan a la estructura del piso 6. Las planchas del piso 5 sur se corren al martes 22. | El cambio de TB3 y TB4 funciona. Correr las planchas al martes 22 es P1 (brecha B3). | 3.3, 3.4 | `decision-center` en [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) |
| 8 | Chat entre jefe de terreno, subcontratista y jefe de bodega para acordar el traslado de perfiles. | Simulado. Se muestra con el [prototipo](../prototypes/reagenda-caso-cero.html) y se dice que es una maqueta. | — | Ninguna (brecha B4) |
| 9 | El administrador ve el registro de P-TAB y pulsa pausa. | Funciona. | 4.1, 4.2 | `decision-center` en [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) |

### Capabilities

Qué requisitos de los cambios se prueban dentro de las 4 horas y cuáles quedan para después.

| Capacidad | Cambio | Requisito | En las 4 horas |
|---|---|---|---|
| `worksite-inputs` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Revisión de entradas | Sí, solo con los datos estructurados de P-TAB |
| `worksite-inputs` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Reinicio de la obra sintética | Sí, como administración, al punto de partida del 14 de diciembre a las 08:00 |
| `worksite-inputs` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Datos inciertos | Después |
| `worksite-inputs` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Origen exclusivo de cada recepción | Después |
| `supply-confirmation` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Consulta anticipada | Sí |
| `supply-confirmation` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Interpretación de compromisos | Sí: respuesta parcial, ambigüedad, hora informada, dato ausente del mensaje e instrucción ajena. Repetición o desfase, después |
| `supply-confirmation` | [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/proposal.md) | Avisos preventivos por responsable | Sí para OC-1043 a terreno, con deduplicación y pausa. Aviso a compras y responsable desconocido después de H4 |
| `supply-confirmation` | [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/proposal.md) | Aviso del subcontratista a bodega | Después |
| `work-readiness` | [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/proposal.md) | Cobertura al inicio del bloque | Sí: entrega parcial, variación de cantidades y entrega al inicio del segundo bloque. Reserva ajena y demanda simultánea, después |
| `work-readiness` | [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/proposal.md) | Estado y evidencia por partida | Después (es el tablero) |
| `work-readiness` | [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/proposal.md) | Restricciones según el suministrador | Después |
| `work-readiness` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Elegibilidad del frente | Sí |
| `decision-center` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Revisión humana | Sí |
| `decision-center` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Conformidad y vigencia | Sí: espera, confirmación y negativa. Cambio concurrente, después |
| `decision-center` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Historial verificable | Sí |
| `decision-center` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Pausa del administrador | Sí. Es lo último que se recorta |
| `decision-center` | [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) | Herramientas acotadas del agente | Sí [R]: catálogo cerrado de 6 herramientas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta` con compuerta humana y `notificar_usuarios`) y bucle acotado con traza en S5 |
| `demo-role-access` | [add-demo-role-login](../openspec/changes/archive/2026-12-19-add-demo-role-login/proposal.md) | Cuentas, sesión y permisos en servidor | P0 vigente; cambio archivado |
| `case-zero-backoffice` | [add-case-zero-backoffice](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/proposal.md) | Entrada, bandeja e historial con controles | P0 archivado y vigente en `openspec/specs/case-zero-backoffice`, con servicios S0, S1, S4 y S5 |
| `progress-tracking` | [record-daily-progress](../openspec/changes/record-daily-progress/proposal.md) | Todos | Después |
| `worksite-documents` | [ingest-worksite-documents](../openspec/changes/ingest-worksite-documents/proposal.md) | Sugerencias trazables de EETT y cubicación y revisión previa | P2, después de H4 y del acuerdo de archivos versionados con S0 |

### Impact

| Qué | Efecto |
|---|---|
| [Definición funcional §9](DEFINICION-FUNCIONAL.md#9-alcance-priorizado-del-mvp) | El plan de 10 horas sigue vigente para el P0 completo. Este plan adelanta el caso cero a las primeras 4 horas. El resto del P0 pasa a la tabla de trabajo posterior. |
| Reparto | Se mantienen los dueños de slice de [§9](DEFINICION-FUNCIONAL.md#9-alcance-priorizado-del-mvp) con un ajuste propuesto [R] para absorber las 2 horas de infraestructura de Mike (`H0:00–H2:00`, tarea `1.5`): Nico construye la búsqueda de trabajo alternativo (`3.1`) y la lógica de backend de propuesta, corrección y doble conformidad (`3.2a` y `3.3a`), para que Mike dedique `H2:00–H3:15` exclusivamente a acceso e interfaz (`1.4`, `3.2b`, `3.3b`, `4.1b` y `4.2b`). Cada tarea tiene un único responsable y ninguna bloquea el inicio de otra. |
| Reglas y contratos | Ninguna regla de negocio ni contrato cambia. El plan usa las reglas RN2 a RN5, RN9, RN10, RN12 a RN14, RN16 y RN18 a RN21 tal como están en el [diccionario](coding-and-architecture-rules.md). |
| Tareas de OpenSpec | Varias quedan hechas solo en parte (solo P-TAB). Una tarea parcial no se marca como terminada. |

---

## Design

### Context

Quién hace qué durante las 4 horas de desarrollo. Cada persona tiene una sola tarea a la vez. Vichi queda fuera de las fases de desarrollo y pruebas técnicas para no ser bloqueante y trabaja en paralelo en producto, narrativa y pitch.

| Persona | Slice | H0:00–H1:00 | H1:00–H2:00 | H2:00–H3:00 | H3:00–H4:00 |
|---|---|---|---|---|---|
| Nico | S0 datos y lógica S4 [R] | Ejemplos compartidos (1.2), carga de la obra (1.3) y mensajes ciegos (1.6 [R]) | Cuentas y sesiones (1.7), trabajo alternativo (3.1) y prueba ciega de 2.4 en H2:00 | Lógica de propuesta, corrección y doble conformidad (3.2a y 3.3a). Si sobra tiempo, inicia planchas al martes 22 (3.4, P1) | Cierra 3.4 hasta H3:15 (si entra), lista real vs. simulado (5.4 [R]) y apoyo en pruebas |
| Seba | S1 cálculo y S5 registro | Valores del caso (1.1 [R]) y cálculo por bloque (2.1) | Termina 2.1. Aviso del paso 1 por API (2.2). Empieza registro (4.1a) | Termina registro (4.1a), controles (4.2a) y pruebas de 2.6 | Coordina recorrido completo (5.1), ensayo en producción (5.3 [R]) y cierra OpenSpec (5.5) |
| Mike | Infra, interfaz y S4 UI | Infraestructura base, persistencia y entorno de producción (1.5) | Despliegue en producción, acceso/contingencia del modelo y primera publicación (1.5) | Acceso, panel y conexión a pasos 1–4 (1.4). Interfaz de propuesta y corrección (3.2b) | Doble conformidad (3.3b), historial (4.1b) y controles (4.2b) hasta H3:15. Publicación final (5.2) y prueba de 5.3 |
| Oscar | S3 consulta y agente [R] | Pregunta al proveedor por servicio/API (2.3) | Entender la respuesta libre (2.4) y catálogo de 6 tools + bucle acotado (2.6 [R]) | Cierra 2.6, aviso a bodega (2.5, P1) y pruebas de 3.2a–3.3a | Prueba interfaz 3.2b–3.3b y reporta fallos |

### Decisions

**Hitos**

| Hito | Hora | Cómo se comprueba |
|---|---|---|
| Acuerdo | H0:20 | Valores del caso confirmados, reparto ajustado (Mike en infra H0–H2) y un ejemplo compartido de cada dato (1.2) |
| Base backend lista | H1:00 | Obra del caso cargada como versión 1 (1.3) y consulta al proveedor (2.3) probadas sin interfaz. Infraestructura en avance |
| Infra en producción y pasos 1–4 | H2:00 | Primera publicación viva en producción con persistencia y acceso al modelo (1.5). Pasos 1 a 4 y frentes alternativos (3.1) verificados por API/pruebas con un mensaje nuevo del proveedor |
| Punta a punta en pantalla | H3:15 | Hito objetivo [R]. Ana y Carla recorren sus vistas autenticadas y el equipo aporta la respuesta nueva y la conformidad de Luis desde el entorno controlado |
| Cierre de funcionalidades | H3:25 | Desde aquí solo se corrigen fallos; publicación final en producción a las H3:30 (5.2) |
| Demo lista | H4:00 | Dos corridas seguidas desde cero en la dirección pública |

**Orden de recorte si falta tiempo.** Lo que no funcione dos veces seguidas en H3:25 sale. Si a las H2:30 la conexión de la interfaz viene atrasada, `3.4` y `2.5` salen de inmediato para proteger `1.4`, `3.2` y `3.3`.

| Orden | Qué sale | Qué se muestra en su lugar |
|---|---|---|
| 1 | Correr las planchas al martes 22 (3.4) | La versión 2 muestra TB3 y TB4 en el piso 6. Se dice que las planchas del piso 5 sur quedan por reprogramar |
| 2 | Aviso a bodega del paso 3 (2.5) | Se dice |
| 3 | Presentación de la pausa en el guion (4.2) | Se explica. Si falta probar el control, las tareas correspondientes de vigilancia, coordinación y backoffice quedan pendientes |
| No se recorta | Respuesta escrita en vivo, cálculo por bloque y doble conformidad | Son la prueba del 30 % de la rúbrica ([§9](DEFINICION-FUNCIONAL.md#9-alcance-priorizado-del-mvp)) |

**Límites del agente y sus herramientas en el caso [R]**

| El agente lo hace solo | Necesita a una persona | Nunca |
|---|---|---|
| Revisar la semana, calcular el faltante, avisar, preguntar al proveedor, entender la respuesta y proponer o recalcular otro trabajo tras una corrección | Corregir o aprobar: jefe de terreno. Confirmar por la cuadrilla: subcontratista. Pausar: administrador | Subir el stock por una promesa. Cambiar el plan sin las dos conformidades. Proponer otro material. Obedecer una instrucción escrita dentro de un mensaje |

**Herramientas del agente en el caso cero [R].** El agente ejecuta un bucle acotado (`stopWhen: isStepCount(n)`) sobre el AI SDK de Vercel (`ai` + `@ai-sdk/anthropic`) con seis herramientas explícitas que envuelven las piezas deterministas ya construidas (`@reagenda/engine`, `@reagenda/db` y S3) y dejan traza en `AuditEventRecord`:

| Herramienta | Qué hace en el caso cero | Compuerta obligatoria |
|---|---|---|
| `contactar_proveedores` | Consulta a Rosa por las 120 planchas de `OC-1043` (paso 2). | Deduplicada por línea y revisión (`RN9`); respeta pausa (`RN18`). |
| `interpretar_respuesta_proveedor` | Extrae y valida los tramos del texto libre de Rosa (paso 3). | Validación determinista (`RN4`, `RN10`): exige respaldo en el texto y saldo abierto; ignora instrucciones ajenas; no sube stock. |
| `evaluar_cuadrillas` | Calcula cobertura y faltante por bloque `TB1`–`TB4` con S1 (paso 4). | Solo cálculo puro (`RN2`–`RN5`, `RN19`–`RN21`), sin mutar plan ni stock. |
| `redistribuir_carga` | Propone frente elegible y cubre también la **corrección de Carla en el paso 5** (piso 4 bloqueado → recalcula piso 6). | Solo propone o recalcula (`RN12`, `RN15`, `RN16`); mantiene Plan v1 sin reservar. |
| `confirmar_propuesta` | Gestiona aprobación de terreno y conformidad del subcontratista para crear Plan v2 (pasos 5–7). | **Compuerta humana de servidor:** nunca acepta identidad enviada por el modelo; exige sesión/conformidad verificada de Carla y Luis y `agentPaused = false` (`RN13`, `RN14`, `RN18`). |
| `notificar_usuarios` | Envía avisos internos deduplicados (alerta `OC-1043` a terreno, bodega en P1, solicitud a Luis y Plan v2 tras doble conformidad). | Destinatarios válidos según F3 (`RN9`, `RN11`, `RN18`); no avisa Plan v2 sin versión aplicada (`RN14`). |

**Procedencia de los datos y simulaciones que se declaran**

| Qué | Cómo se usa en la demo |
|---|---|
| EETT, cubicación, programa semanal, OC, guías de despacho y nómina de cuadrillas | Archivos con datos inventados, los de las tablas de [§10.1](DEFINICION-FUNCIONAL.md#101-caso-cero-el-caso-del-pitch). Nico fija los valores |
| Mensajes del proveedor, del jefe de terreno y del subcontratista | Carla escribe en su sesión. El equipo aporta la respuesta inédita de Rosa y la conformidad de Luis mediante el entorno controlado del dominio |
| Cargos | El equipo opera las cuentas sintéticas de Ana y Carla. Rosa y Luis intervienen como actores sintéticos del ensayo |
| Reloj diario | Es el botón «Revisar ahora» |
| Chat combinado del paso 8 | Maqueta del prototipo |

### Risks / Trade-offs

**Brechas entre el caso cero y los cambios OpenSpec.** No bloquean el inicio de ninguna tarea: mientras se acuerdan, se construye sobre la propuesta o un contrato provisional.

| # | Brecha | Efecto | Propuesta [R] | Decide |
|---|---|---|---|---|
| B1 | El programa del caso muestra a los eléctricos en el piso 4 el viernes (EL3 y EL4). Si el agente lee ese dato, descarta el piso 4 y nunca lo propone. | El paso 5, donde el jefe de terreno corrige, pierde sentido. | En los datos que lee el agente, el piso 4 figura liberado. Que los eléctricos siguen ahí lo sabe solo el jefe de terreno y lo aporta al corregir. | Seba / Nico |
| B2 | El aviso al jefe de bodega por despacho incompleto (paso 3) no tiene requisito. Los cambios solo cubren el aviso del subcontratista. | La tarea 2.5 no tiene escenario contra qué probar. | Agregar el requisito a `supply-confirmation` en [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) en paralelo. Si no hay acuerdo en H2:00, se recorta. | Seba |
| B3 | Correr el trabajo desplazado al martes 22 (TB5 y TB6) no tiene requisito. El escenario «Confirmación» solo mueve los dos bloques al piso 6. | La tarea 3.4 no tiene escenario contra qué probar. | Agregar el escenario a `decision-center` en [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/proposal.md) en paralelo. Si no hay acuerdo en H2:15, se recorta. | Nico |
| B4 | El chat combinado del paso 8 está fuera del P0. | Se muestra como maqueta. | Proponer un cambio nuevo después de las 4 horas. | Seba |

**Puntos por definir y riesgo de cronograma.** No bloquean el inicio.

| Punto | Estado | Quién |
|---|---|---|
| Dónde se publica y cómo se guardan los datos en producción | Se resuelve en la tarea `1.5` (`H0:00–H2:00`) | Mike |
| Qué pasa si el modelo de lenguaje falla o demora en vivo, sin video | Contingencia mínima en `1.5` (`H0:00–H2:00`); ensayo formal de fallo en trabajo posterior (fila 2) | Mike |
| Reparto de `3.1` y lógica de backend de `3.2a`–`3.3a` a Nico | Propuesto [R] | Seba / Nico |
| Bloques de jornada (P1) y entrega sin hora (P2) de la [sección 0](DEFINICION-FUNCIONAL.md#0-decisiones-del-equipo) | Valores provisionales | Seba |
| Concentración de interfaz en `H2:00–H3:15` (75 min) y reducción del ensayo en producción a 30 min (`H3:30–H4:00`) | Riesgo aceptado [R]. Mitigación: validar todo el backend contra `1.2` antes de `H2:00`, delegar lógica `3.2a`–`3.3a` a Nico y aplicar recortes sin excepciones en `H3:25` | Mike |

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
| 2.2 | H1:25–H1:45 | P0 | Seba | Nico | Paso 1: «Revisar ahora» simula el reloj. S1 usa la revisión confirmada por S0 y genera el aviso de despacho sin confirmar de las 120 planchas de OC-1043. | 1.3, 2.1 (integración) | Positivo: el aviso a terreno nombra partida, material, OC, cantidad y bloques. Bloqueos: repetir la revisión conserva un aviso por tipo, obra, partida, material y revisión. Con S5 activo, la pausa impide el envío. | [monitor 1.1](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md), parcial |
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
| 3.3b | H3:00–H3:15 | P0 | Mike | Nico | Pasos 5 a 7 (interfaz): flujo de aprobación del jefe de terreno, conformidad simulada de Luis en entorno controlado y vista de la versión 2 en pantalla. | 1.4, 3.3a (integración) | Positivo: tras ambas confirmaciones desde pantalla se muestra la versión 2 con TB3 y TB4 en piso 6. Bloqueo: con una sola conformidad la UI mantiene versión 1. | [coordinate 2.2](../openspec/changes/coordinate-material-shortage/tasks.md); [acceso 2.2](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md); [backoffice 2.1](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) |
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
| 5.1 | H3:15–H3:30 | P0 | Seba | Nico | Recorrer los pasos 1 a 7 y 9 con ambas sesiones, respuesta inédita y conformidad de Luis en el entorno controlado. A las H3:25 se aplica el orden de recorte y cierran funcionalidades. | 1 a 4 (integración) | Al cerrar la sesión de Ana e ingresar como Carla, se descartan los datos de la sesión anterior. Se verifican teclado, pantalla pequeña y bloqueo por rol. Ninguna sesión del panel puede actuar como Rosa o Luis. | [coordinate 3.1](../openspec/changes/coordinate-material-shortage/tasks.md), parcial; [acceso 2.2](../openspec/changes/archive/2026-12-19-add-demo-role-login/tasks.md); [backoffice 3.1](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/tasks.md) |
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

### Piloto documental S10 (fila 15)

1. Preparar EETT y cubicación sintéticas con referencia de 65/55 planchas, un frente homónimo, una revisión sustituida y un archivo de otra obra. Acordar con S0 cómo leer el archivo por obra y versión y cómo entregar el borrador con evidencia ([ingesta 1.1–1.2](../openspec/changes/ingest-worksite-documents/tasks.md)).
2. Comparar lectura directa con RAGFlow en ese corpus, con autorización previa si se usa un servicio externo. Medir aciertos de tipo y vínculo, exactitud de filas y citas, errores y tiempo de revisión. La elección del adaptador depende de la prueba ([ingesta 1.3](../openspec/changes/ingest-worksite-documents/tasks.md)).
3. Oficina técnica solicita analizar una versión concreta y revisa sugerencias de tipo, material, unidad, cantidad y vínculos a partidas y frentes. Conservar el origen de cada dato. Probar rechazo de otra obra, lectura fallida, evidencia insuficiente o sustituida e instrucciones incrustadas. El reintento conserva un solo borrador aceptado para S0 ([ingesta 2.1–2.2](../openspec/changes/ingest-worksite-documents/tasks.md)).
4. Administración confirma en S0. Seba y Nico comparan en S1 la cobertura producida por entradas manuales y por datos equivalentes del borrador confirmado. Registrar el resultado y el tiempo de revisión con una muestra nueva ([ingesta 3.1](../openspec/changes/ingest-worksite-documents/tasks.md)).

El caso cero sigue usando entradas sintéticas estructuradas. Extracción de programa, nómina, OC o guías, conciliación, revisión de cambios de diseño, cierre de partida, residuos y ERP corresponden a alcances posteriores.
