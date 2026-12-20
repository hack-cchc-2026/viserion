# Leadway · Contexto previo del plan del MVP del caso cero

Este archivo conserva la propuesta, el diseño y el detalle del piloto documental que antes estaban en el [plan del MVP del caso cero](PLAN-MVP-CASO-CERO.md). El plan mantiene solo la hoja de ruta y las tareas. Este contexto no se actualiza con el avance: el estado vigente está en el plan y en [OpenSpec](../openspec/).

**Estado:** propuesta del 19 de diciembre de 2026, pendiente de acuerdo del equipo. **Alcance:** construir el [caso cero](DEFINICION-FUNCIONAL.md#101-caso-cero-el-caso-del-pitch) de punta a punta en 4 horas de reloj, con los cuatro integrantes de desarrollo (`Nico`, `Seba`, `Mike` y `Oscar`) en paralelo, y dejarlo funcionando en producción para una demostración en vivo. Vichi queda fuera de las fases de desarrollo, acuerdos técnicos y pruebas de aceptación para no ser bloqueante, y trabaja en paralelo en producto, narrativa y pitch. Mike dedica las primeras 2 horas (`H0:00–H2:00`) a infraestructura y despliegue en producción, mientras el resto construye y prueba el núcleo por contrato/API para conectar la interfaz desde `H2:00`.

El cronograma base ordena las tareas de [coordinate-material-shortage](../openspec/changes/coordinate-material-shortage/tasks.md), [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) y [record-daily-progress](../openspec/changes/record-daily-progress/tasks.md). La revisión incorpora el acceso por sesión y el backoffice de P-TAB como P0 propuesto. El piloto documental S10 queda en P2, después de H4.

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
| 1 | La corrida global diaria de las 07:00 (`America/Santiago`) inicia el análisis preventivo; en el caso cero se ve el aviso al jefe de terreno por las 120 planchas sin despacho confirmado para jueves y viernes. | La revisión manual funciona como disparador independiente. El tick BullMQ y su único `POST` autenticado por lote están propuestos y pendientes de implementación y verificación; la API deberá enumerar todos los `Work` y devolver un resultado por obra. | 1.3, 2.1, 2.2 | `daily-preventive-analysis` en [schedule-daily-preventive-analysis](../openspec/changes/schedule-daily-preventive-analysis/proposal.md) y `work-readiness` en [monitor-partida-readiness](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/proposal.md) |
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
| Reloj diario | Propuesta [R]: scheduler BullMQ a las 07:00 `America/Santiago`, con un `POST` autenticado por lote. «Revisar ahora» permanece como disparador manual independiente; el scheduler aún no está implementado. |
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
## Piloto documental S10 (fila 15 del trabajo posterior)

1. Preparar EETT y cubicación sintéticas con referencia de 65/55 planchas, un frente homónimo, una revisión sustituida y un archivo de otra obra. Acordar con S0 cómo leer el archivo por obra y versión y cómo entregar el borrador con evidencia ([ingesta 1.1–1.2](../openspec/changes/ingest-worksite-documents/tasks.md)).
2. Comparar lectura directa con RAGFlow en ese corpus, con autorización previa si se usa un servicio externo. Medir aciertos de tipo y vínculo, exactitud de filas y citas, errores y tiempo de revisión. La elección del adaptador depende de la prueba ([ingesta 1.3](../openspec/changes/ingest-worksite-documents/tasks.md)).
3. Oficina técnica solicita analizar una versión concreta y revisa sugerencias de tipo, material, unidad, cantidad y vínculos a partidas y frentes. Conservar el origen de cada dato. Probar rechazo de otra obra, lectura fallida, evidencia insuficiente o sustituida e instrucciones incrustadas. El reintento conserva un solo borrador aceptado para S0 ([ingesta 2.1–2.2](../openspec/changes/ingest-worksite-documents/tasks.md)).
4. Administración confirma en S0. Seba y Nico comparan en S1 la cobertura producida por entradas manuales y por datos equivalentes del borrador confirmado. Registrar el resultado y el tiempo de revisión con una muestra nueva ([ingesta 3.1](../openspec/changes/ingest-worksite-documents/tasks.md)).

El caso cero sigue usando entradas sintéticas estructuradas. Extracción de programa, nómina, OC o guías, conciliación, revisión de cambios de diseño, cierre de partida, residuos y ERP corresponden a alcances posteriores.
