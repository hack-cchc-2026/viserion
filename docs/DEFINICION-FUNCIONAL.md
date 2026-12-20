# Leadway · Definición funcional consolidada

**Estado:** decisiones D1–D8 ratificadas por el equipo el 19 de diciembre de 2026. **Track:** 2 · Agentes para la obra. **Archivo único:** todo cambio de alcance se registra aquí (ver [registro de cambios](#registro-de-cambios)).

Este documento no reemplaza a OpenSpec. Lo normativo vive en [openspec/changes](../openspec/changes/) hasta que se verifique, y después en [openspec/specs](../openspec/specs/).

Documentos hermanos, con los mismos nombres: [diagrama de división del trabajo](diagrama-division-trabajo.mermaid), [asignaciones de trabajo por bloque horario](ASIGNACIONES-DE-TRABAJO.md) y [arquitectura](arquitectura/diagrama/reagenda.md).

**Cómo leer las marcas**

| Marca | Significa | De dónde sale |
|---|---|---|
| **[V]** | Validado con una persona del rubro | [Mentoría 1](investigacion/14-mentoria-reagenda-y-eett.md), [mentoría 2](mentorias/ricardo-bifanni-19dic-mentoria-2.md), [apuntes del 19](mentorias/ricardo-19dic-10am.md), [entrevista](investigacion/10-entrevista-y-validacion-de-campo.md) |
| **[D]** | Decidido por el equipo | Sección 0 |
| **[H]** | Hipótesis del equipo, sin validar en terreno | [Propuesta](investigacion/propuestas/reagenda.md), [cambio vigente](../openspec/changes/coordinate-material-shortage/proposal.md) |
| **[R]** | Recomendación de este documento, pendiente de acuerdo | Síntesis |

Lo validado viene de pocas personas. Orienta el diseño, no prueba frecuencia, ahorro ni disposición a pagar.

---

## 0. Decisiones del equipo

Ratificadas el 19 de diciembre de 2026. Cierran las contradicciones que había entre documentos.

| # | Decisión [D] | Qué cambia |
|---|---|---|
| D1 | El **administrador de obra** es el dueño del agente: configura, pausa y recibe lo que escala. El **jefe de terreno** decide la secuencia y el cambio de cuadrilla. | Deja de valer «el dueño es el jefe de terreno» de [JURADO](equipo-hackathon/JURADO.md). |
| D2 | La **partida** es la unidad que se ve y se sigue durante toda la obra: su avance, sus ejecuciones y sus restricciones. El cálculo se hace por **asignación de trabajo de bloque horario**. El **jefe de terreno carga el parte diario** en vivo. | Modelo de dominio nuevo (ver [diagrama](diagrama-division-trabajo.mermaid)). El avance entra al P0. |
| D3 | Entra al P0 una regla nueva: partida próxima sin OC → aviso a abastecimiento. Lo demás que pidió el mentor queda en P1 y P2. | Slice S2. |
| D4 | El desarrollo se divide por **slices funcionales**. Cada slice tiene un dueño que lo construye de punta a punta. Los [roles](equipo-hackathon/ROLES.md) son **champions**: dan seguimiento a un tema transversal, no reparten el código por capas. | Secciones 9, 11 y 16. |
| D5 | Canal: **bandejas internas por rol** y una **interfaz de chat propia**. No se usa Telegram. El prototipo es [reagenda-chat.html](../prototypes/reagenda-chat.html). **Enmienda (2026-12-20):** el proveedor externo no tiene usuario en la aplicación, porque una obra trabaja con muchos proveedores, y se comunica con el agente por **WhatsApp mediante Kapso**; el chat propio sigue siendo el canal de cargos internos y subcontratistas. Se implementa en `add-live-multiuser-chat`. | Arquitectura y demo. |
| D6 | Persistencia con **SQLite y Prisma**. Deja abierta la migración a Postgres, que no entra en la demo. | Arquitectura. No hay estado solo en memoria. |
| D7 | El equipo eligió el **Track 2 · Agentes para la obra**. | Foco, usuario, problema y pitch (sección 3). |
| D8 | Hay OC de la constructora y OC del subcontratista. **La OC del subcontratista no se controla.** Sí se controla que su capataz o responsable **avise a tiempo al jefe de bodega** para recibir el material en la bodega de la obra. Entra al P0. | Regla RN6, slice S6. |

**Puntos por confirmar.** Son valores de partida propuestos [R]. No bloquean el inicio, pero alguien del equipo debe confirmarlos antes de la primera integración.

| # | Punto | Valor de partida | Confirma |
|---|---|---|---|
| P1 | Bloques de una jornada | 08:00–12:00 y 13:00–17:00 | Vichi |
| P2 | Cuándo cuenta una recepción de la que solo se sabe el día | Desde la jornada siguiente | Vichi |
| P3 | Con cuánta anticipación debe llegar el aviso de recepción del subcontratista | 2 días antes del primer bloque que usa el material | Vichi |
| P4 | Hora límite para cargar el parte diario | Fin de la jornada, 18:00 | Vichi |
| P5 | Lugar del **jefe de obra**: aparece en los perfiles de la sección 4 y no en la tabla de usuarios | Sin función en el MVP | Vichi |
| P6 | Si Vichi construye un slice | No; acepta cada slice y prepara el pitch | Vichi |

**Vacío detectado.** El prompt original menciona un documento de «actores y flujos de usuario» que no está en el repositorio. Este análisis usa la lista de 14 flujos del [prompt](prompts/flujos-usuarios.md), la mentoría 2 y la sección 4.

---

## 1. Resumen ejecutivo

- **Qué es.** Un agente para la obra. Revisa cada día las partidas próximas y comprueba, bloque por bloque, si cada cuadrilla tendrá material para trabajar.
- **Qué hace cuando algo falta.** Identifica al responsable, le pregunta o le avisa, entiende la respuesta, recalcula y, si no hay solución a tiempo, propone otra actividad para la cuadrilla.
- **Qué sigue.** El avance de cada partida, con el parte diario que carga el jefe de terreno.
- **Qué no hace.** No compra, no aprueba órdenes, no cambia materiales y no modifica el plan sin dos conformidades humanas.
- **Para quién.** El equipo de obra: administrador (dueño), jefe de terreno (decide y reporta) y jefe de bodega (recibe). Segmento: constructoras de vivienda en obra urbana [V].
- **MVP.** Cinco flujos, ocho slices, un solo caso de demostración, datos sintéticos. El P0 creció con las decisiones D2 y D8: el presupuesto de 10 horas queda justo (ver sección 9).

## 2. Definición del producto por slices funcionales

Un slice es una parte del producto que se puede mostrar funcionando de punta a punta. Cada uno tiene un dueño [D4]. El detalle está en la [sección 16](#16-slices-funcionales-del-producto).

| Slice | Qué ve el usuario | Prioridad |
|---|---|---|
| S0 Modelo y datos | La obra de ejemplo cargada y guardada, con versión y origen | P0 |
| S1 Tablero de partidas | Cada partida con su avance y su estado; qué cuadrilla queda sin material y en qué bloque | P0 |
| S2 OC preventiva | Aviso a abastecimiento cuando una partida próxima no tiene OC | P0 |
| S3 Consulta al proveedor | Pregunta por chat, respuesta libre entendida, faltante recalculado | P0 |
| S4 Propuesta y doble conformidad | Alternativa para la cuadrilla, corrección, aprobación y confirmación | P0 |
| S5 Registro y pausa | Historia de la partida y botón para detener al agente | P0 |
| S6 Aviso de recepción del subcontratista | El agente pide el aviso al subcontratista y se lo pasa al jefe de bodega | P0 |
| S7 Parte diario y avance | El jefe de terreno carga lo ejecutado; cambia el avance de la partida | P0 |
| S8 Guía contra OC | Aviso cuando lo recibido no coincide con lo comprometido | P1 |
| S9 Avisos al prevencionista | El prevencionista sabe qué carga llega y a qué hora | P1 |
| S10 Documentos de obra | Lectura de EETT y cubicación con revisión humana | P2 |
| S11 Cambio de diseño | Recalcula qué cubren las OC cuando cambia un plano | P2 |
| S12 Cierre y residuos | Recepción de partida, mermas y retiro de residuos | P2 |

## 3. Problema y propuesta de valor

| | Hoy | Con Leadway |
|---|---|---|
| **Problema principal** | El equipo de obra no sabe con certeza si una partida podrá ejecutarse el día programado. Se entera cuando el material no llegó y la cuadrilla ya está parada [V]. | Lo sabe con días de anticipación, por partida, cuadrilla y bloque horario. |
| **Por qué pasa** | La información está repartida: plan semanal, cubicación, OC, guías de despacho, bodega y avance. Nadie la cruza a diario [V]. | El agente la cruza cada mañana y ante cada dato nuevo. |
| **Cómo se resuelve hoy** | Llamadas de urgencia al proveedor y a la cuadrilla [V]. | El agente pregunta antes y deja la respuesta registrada. |
| **Qué se pierde** | Jornadas de cuadrilla y plazo de la partida [H]. Sin medir. | Se propone otra actividad viable antes de perder la jornada. |
| **Objetivo del agente** | — | Que cada partida próxima tenga confirmado lo que necesita, o un responsable trabajando en lo que falta. |
| **Propuesta de valor** | — | Menos cuadrillas paradas, cada restricción con dueño y fecha, y el avance de cada partida al día. |

### Encaje con el Track 2 · Agentes para la obra

**Referencia.** Ficha de [bases v4](investigacion/01-bases-y-estrategia.md) del 17 de diciembre. El PDF oficial no está en el repositorio. El texto del track se toma de la revisión del [encaje](investigacion/12-encaje-track-reagenda.md), que cita las pp. 15–16: el Track 2 cubre planificación, avance, cuadrillas, calidad, seguridad y bodega, y nombra como ejemplos el seguimiento de restricciones y la anticipación de faltantes.

| Ámbito del Track 2 | Qué hace Leadway | Slice |
|---|---|---|
| **Anticipar faltantes** (ejemplo de las bases) | Calcula por bloque horario qué cuadrilla queda sin material y desde cuándo | S1, S3 |
| **Seguir restricciones hasta liberarlas** (ejemplo de las bases) | Abre cada restricción, la lleva a su responsable y la sigue hasta cerrarla | S2, S3, S6 |
| **Planificación** | Vigila las partidas de la ventana próxima contra el plan semanal | S1 |
| **Cuadrillas** | Propone otro frente para la cuadrilla y espera las dos conformidades | S4 |
| **Avance** | Parte diario y avance físico por partida | S7 |
| **Bodega** | Stock, recepciones y aviso previo de lo que llega | S6, S8 |
| **Seguridad** | Aviso anticipado de cargas al prevencionista | S9 (P1) |
| **Calidad** | No se cubre. Un cambio de material se deriva a ITO y proyectista | Fuera |

**Lo que parece del Track 3 y cómo se lee desde la obra.** Las OC, el proveedor y abastecimiento aparecen en el producto, pero como **datos de entrada y canales de coordinación**. El resultado siempre es una decisión de ejecución en terreno: qué cuadrilla trabaja dónde y cuándo.

| Elemento | Lectura de cadena de valor (Track 3) | Lectura de obra (Track 2), que es la nuestra |
|---|---|---|
| Orden de compra | Gestionar la compra | Saber si el material estará para el bloque en que se necesita |
| Proveedor | Relación comercial | Levantar una restricción de la partida |
| Abastecimiento | Proceso de compras | Responsable de una restricción que frena a terreno |
| Subcontratista | Contrato y pago | Cuadrilla que ejecuta y aviso de recepción a bodega |

Leadway no toca contratos, pagos, estados de pago ni financiamiento.

**Frase para el pitch.** «Leadway es un agente para la obra: anticipa qué cuadrilla quedará sin material, sigue cada restricción hasta liberarla y propone otra actividad, que el jefe de terreno aprueba».

**Revisión frente a la rúbrica** (pesos de la ficha v4; hoy no hay producto construido en este repositorio).

| Criterio | Peso | Estado | Qué falta observar |
|---|---|---|---|
| Avance construido / demo funcional | 30 % | **Solo propuesto.** Los prototipos son maquetas | El caso de la sección 10 corriendo con una respuesta nueva, en el repositorio asignado |
| Pertinencia | 25 % | **Alineado en diseño** con dos ejemplos expresos del Track 2 | Mostrar al equipo de obra como usuario, no a compras |
| Decisiones técnicas | 25 % | **Solo propuesto** | Defender IA para texto y código para cuentas; mostrar un caso bloqueado |
| Valor de uso y presentación | 20 % | **Solo propuesto** | Responder las cinco preguntas con acciones visibles |

## 4. Matriz de usuarios y responsabilidades

### Responsabilidades en obra y participación en Leadway

Las necesidades y observaciones de mentoría describen el trabajo en obra. La última columna conserva el alcance propuesto para Leadway. **Usa** indica operación directa y **recibe** indica avisos o preguntas. Las responsabilidades pueden variar según la obra y el contrato.

| Usuario | Necesidad principal | Observaciones del mentor | Participación en Leadway |
|---|---|---|---|
| **Administrador de obra** | Tener certeza de que las partidas podrán ejecutarse. | Aprueba y valida documentos. | Usa (P0). Es dueño del agente, configura la obra, pausa el agente y recibe los casos escalados. |
| **Jefe de terreno** | Saber qué actividades puede ejecutar y cuáles están bloqueadas. | Analiza y evalúa los avances. | Usa (P0). Corrige, aprueba o rechaza cambios de frente. Carga el parte diario al cierre de cada jornada. |
| **Planificador (equipo de planificación)** | Anticipar restricciones de las próximas semanas. | El equipo reúne al jefe de terreno, al administrador de obra y a adquisiciones. | Aporta el plan semanal vigente. |
| **Compras (adquisiciones o abastecimiento)** | Gestionar el abastecimiento y los compromisos de proveedores. | Emite las órdenes de compra (OC). | Recibe (P0) avisos de OC faltantes. |
| **Jefe de bodega** | Controlar las recepciones y la disponibilidad de materiales. | Debe recibir del proveedor la información de cada entrega. | Recibe (P0) el aviso de recepción de las compras del subcontratista. Aporta datos de stock en P0. En P1 registra cada recepción según la guía de despacho. |
| **Oficina técnica** | Verificar el cumplimiento de las especificaciones técnicas y las cubicaciones. | El equipo valida la calidad de las compras. | En P2 se propone que revise los datos extraídos de documentos. Falta confirmar esa función. |
| **Proveedor** | Confirmar compromisos de entrega por mensajería. | — | Recibe (P0) consultas sobre líneas de OC y responde con cantidad y fecha en texto libre, sin operar el sistema. |
| **Subcontratista / capataz** | Confirmar la disponibilidad de recursos y el cumplimiento de las partidas. | Recibe las instrucciones del jefe de terreno. | Recibe (P0) propuestas de cambio de frente. La empresa subcontratista confirma o rechaza el cambio para su cuadrilla (RN13). Cuando compra su propio material, avisa (P0) cantidad, fecha y hora de llegada para que bodega lo reciba (RN6). |
| **Prevencionista de riesgos** | Identificar restricciones de seguridad, acceso o simultaneidad de actividades. | Debe estar siempre informado de las recepciones de materiales y vela por la meta de cero accidentes. | En P1 recibe aviso anticipado de cada recepción, con la carga y la hora prevista. |

Otros actores del alcance original mantienen sus responsabilidades. La ITO y el proyectista evalúan y aprueban cambios de material fuera del sistema. El responsable de residuos recibe avisos de retiro en P2.

### Matriz comparativa de roles en obra (6 perfiles de usuario)

Estos perfiles orientan el diseño de la experiencia de usuario [H]. El jefe de obra coordina fases e hitos, mientras que el jefe de terreno verifica qué frentes están listos para la semana. El perfil del capataz describe la ejecución por turno.

| Rol | Horizonte principal | Foco central | Fricción clave de la experiencia de usuario |
|---|---|---|---|
| **Administrador de obra** | Trimestral y cierre mensual | Margen, contratos, caja y relación con el mandante y la inspección técnica de obra (ITO) | Los datos llegan tarde y cuesta conciliar el avance físico con la contabilidad. |
| **Jefe de obra** | Mensual y por fases | Hitos, coordinación de especialidades y planificación colaborativa desde los hitos (*pull planning*) | Cuesta rastrear los cambios y detectar cuellos de botella. |
| **Oficina técnica** | Semanas a meses | Planos, modelos BIM/IFC, solicitudes de información (RFI) y compras | Debe ingresar los mismos datos dos veces y quedan restricciones sin liberar. |
| **Jefe de terreno** | Semanal y planificación anticipada (*lookahead*) | Porcentaje de plan cumplido (PPC), frentes listos y subcontratos | Se asumen compromisos con restricciones pendientes y las causas de no cumplimiento (CNC) son poco claras. |
| **Prevencionista de riesgos** | Continuo, en prevención y auditoría | Seguridad y salud ocupacional (SSO), permisos, comité paritario de higiene y seguridad (CPHS) y paralizaciones | Se duplican registros y se incorpora al prevencionista demasiado tarde. |
| **Capataz** | Diario y por turno | Cuadrilla, rendimiento y ejecución sin retrabajo | Recibe instrucciones ambiguas y tiene poca conectividad en terreno. |

**Qué toma el diseño de estos perfiles.** Cada rol ve su propio horizonte: el administrador ve el avance por partida y lo que escaló; el jefe de terreno ve la semana, bloque por bloque; el capataz o subcontratista recibe una pregunta concreta por chat, sin pantallas que aprender.

**Acceso del caso cero [R].** La demo dispone de una cuenta persistente en SQLite por rol canónico, con correo electrónico sintético único y contraseña sintética. Solo `admin` (Ana) y `site_manager` (Carla) pueden iniciar sesión con las credenciales de su cuenta. El primer incremento, [acceso por rol](../openspec/changes/archive/2026-12-19-add-demo-role-login/proposal.md), termina con la sesión autenticada y protege las API disponibles de lectura, carga y reinicio de obra, reservadas a administración. El segundo incremento, [backoffice](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/proposal.md), entrega el selector de obra y las vistas por rol: historial y controles para administración, bandeja y decisiones de propuesta para terreno. La autorización de pausa y aprobación se verifica al implementar las operaciones de `coordinate-material-shortage`.

El comportamiento verificado del primer incremento se registra en la [especificación vigente de acceso por rol](../openspec/specs/demo-role-access/spec.md). El cambio `add-demo-role-login` se archivó tras sincronizar su especificación vigente. El selector y el panel del segundo incremento se registran en la [especificación vigente del backoffice](../openspec/specs/case-zero-backoffice/spec.md); el cambio `add-case-zero-backoffice` se archivó tras verificar sus cuatro tareas sobre SQLite. Las reglas de pausa y de aprobación de propuestas conservan el estado de propuesta en `coordinate-material-shortage`.

**Entrada directa a la obra [R], archivado; vigente en `case-zero-backoffice`.** [`open-single-worksite`](../openspec/changes/archive/2026-12-20-open-single-worksite/proposal.md) modifica `case-zero-backoffice`: si la sesión tiene una sola obra autorizada y disponible, después de iniciar sesión se abre directo su panel, sin el selector ni el botón "Volver a obras". Con dos o más obras se muestra el selector. Hoy cada cuenta tiene una sola obra. Además, administración (Ana) llega al chat: el panel le ofrece historial y controles y chat, y cada una de esas vistas enlaza la otra.

**Acceso rápido de demostración [R], archivado; vigente en `demo-role-access`.** [`add-demo-quick-login`](../openspec/changes/archive/2026-12-20-add-demo-quick-login/proposal.md) agrega, solo con `LEADWAY_DEMO_LOGIN=true`, una tarjeta por cada cuenta con acceso web (Ana, Carla, Paula, Marta, Luis y Diego) en la pantalla de inicio. Elegirla inicia sesión con las credenciales de esa cuenta por el mismo camino del formulario, así que sesión, cargo y permisos no cambian. Rosa no aparece. Con la variable apagada o ausente, la pantalla queda igual que hoy y no expone datos de cuentas. El formulario de correo y contraseña queda siempre visible arriba; las tarjetas van debajo, encabezadas por el cargo.

## 5. Mapa general de flujos

Catorce flujos originales quedan en cinco flujos base, dos de evolución y uno transversal. El orden es el ciclo de vida de la obra.

```mermaid
flowchart LR
  F1["F1 · Preparar la obra"] --> F2["F2 · Vigilar partidas"]
  F2 -->|"falta algo"| F3["F3 · Levantar restricciones"]
  F3 -->|"resuelta"| F2
  F3 -->|"no llega a tiempo"| F4["F4 · Reprogramar con aprobación"]
  F4 -->|"plan nuevo"| F2
  F5["F5 · Registrar el avance"] -->|"parte diario"| F2
  F6["F6 · Cambio de diseño · P2"] -.->|"documento nuevo"| F1
  F5 -.->|"partida terminada"| F7["F7 · Cierre y residuos · P2"]
  T1["T1 · Control y registro"] -.- F1
  T1 -.- F2
  T1 -.- F3
  T1 -.- F4
  T1 -.- F5
```

| Flujo | Tipo | Una línea |
|---|---|---|
| F1 Preparar la obra | Base | Cargar la obra y dejar los datos confiables |
| F2 Vigilar partidas | Base | Cruzar todo cada día y marcar qué partida y qué cuadrilla están en riesgo |
| F3 Levantar restricciones | Base | Llevar cada faltante a su responsable y seguirlo hasta cerrarlo |
| F4 Reprogramar con aprobación | Base | Si no se resuelve a tiempo, proponer otra actividad y esperar las conformidades |
| F5 Registrar el avance | Base | El jefe de terreno carga el parte diario y la partida actualiza su avance |
| F6 Cambio de diseño | Subflujo de F1 → F2 | Un plano nuevo vuelve a disparar la carga y la revisión |
| F7 Cierre y residuos | Independiente, futuro | Recepción de la partida y visibilidad de residuos |
| T1 Control y registro | Transversal | Pausa, corrección y registro en todos los flujos |

## 6. Flujos funcionales consolidados

### F1 · Preparar la obra

| Campo | Contenido |
|---|---|
| **Objetivo** | Tener una versión de la obra con datos enlazados y de origen conocido. |
| **Actor principal** | Administrador de obra |
| **Actores secundarios** | Planificación, abastecimiento, bodega (aportan datos) |
| **Evento que lo activa** | Obra nueva, o llega una versión nueva de un dato |
| **Información requerida** | Etapas y partidas con cantidad total y unidad; actividades por frente; asignaciones de trabajo (cuadrilla, fecha, bloque, cantidad); requerimientos (material, consumo por unidad, quién suministra); OC y sus líneas con estado; recepciones; stock y reservas; responsables; días de anticipación |
| **Acciones autónomas** | Validar, enlazar, marcar dudas, conservar la versión anterior si falla |
| **Decisión humana** | Confirmar la versión; resolver datos en conflicto |
| **Excepciones** | Referencia a otra obra, unidad sin conversión, stock vacío (es desconocido, no cero), dos fuentes que discrepan |
| **Resultado** | Versión de obra numerada, guardada y lista para calcular |
| **Prioridad** | P0 con archivos CSV sintéticos. Configuración editable en P1. Lectura de EETT y planos en P2 |

1. El administrador carga los datos de la obra.
2. El agente comprueba que cada dato pertenezca a la misma obra y que las unidades sean compatibles.
3. El agente muestra las filas con problema y su motivo.
4. El administrador corrige o confirma.
5. El agente publica la versión con origen y fecha de cada dato.

**Documentos P2 [R].** En [`ingest-worksite-documents`](../openspec/changes/ingest-worksite-documents/proposal.md), oficina técnica solicita analizar una EETT o cubicación ya cargada de su obra. La aplicación sugiere el tipo y los datos vinculados a partidas, frentes y materiales con evidencia del archivo. Oficina técnica revisa los vínculos y resuelve las dudas. S0 recibe un borrador y el administrador confirma la revisión válida antes de que sus datos entren al cálculo. Si el origen es insuficiente, ambiguo o cambió, la sugerencia queda pendiente y se conserva la revisión confirmada.

```mermaid
flowchart TD
  A["Administrador carga datos"] --> B{"¿Datos coherentes?"}
  B -->|"sí"| C["Versión publicada con origen y fecha"]
  B -->|"no"| D["Agente muestra la fila y el motivo"]
  D --> E["Se conserva la versión anterior"]
  E --> A
  C --> F["Habilita F2"]
```

### F2 · Vigilar partidas

| Campo | Contenido |
|---|---|
| **Objetivo** | Saber, por cada partida próxima, si cada asignación tendrá material al empezar su bloque. |
| **Actor principal** | Agente |
| **Actores secundarios** | Administrador y jefe de terreno (leen el tablero) |
| **Evento que lo activa** | La revisión manual de la obra de la sesión desde «Revisar Partidas» en el bloque de acciones de la obra o desde «Revisar ahora» en chat y Administración. También activan la vigilancia los datos nuevos, el tick global a las 07:00 `America/Santiago` y «Analizar todas las obras» desde una cuenta de administración con permiso global. Los dos disparadores globales se rigen por [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md). |
| **Información requerida** | Versión de obra vigente de F1 y avance de F5 |
| **Acciones autónomas** | Calcular cobertura por bloque, clasificar la partida, abrir una restricción con su tipo |
| **Decisión humana** | Ninguna. Solo lectura |
| **Excepciones** | Dato desconocido o en conflicto: la partida queda «por verificar», nunca en verde |
| **Resultado** | Tablero por partida con avance y estado, y lista de restricciones abiertas |
| **Prioridad** | P0 |

1. El agente toma las partidas con asignaciones dentro de la ventana de anticipación.
2. Por cada requerimiento mira quién suministra.
3. **Si suministra la constructora:** compara lo cubicado con lo que tiene OC. Si falta OC, abre una restricción.
4. **Si suministra el subcontratista:** no mira su OC. Comprueba que exista un aviso de recepción a bodega dentro del plazo. Si no existe, abre una restricción.
5. Recorre las asignaciones por orden de inicio de bloque. A cada una le asigna stock libre y recepciones ya llegadas a esa hora.
6. Marca cada partida: **verde** (cubierta), **amarillo** (cubierta solo con promesas, o por verificar), **rojo** (alguna asignación sin material).
7. Muestra el motivo: cuadrilla, frente, bloque y cantidad que falta, con la evidencia usada.

**Detalle por material vigente [V].** La tarjeta de partida muestra la descripción técnica y el estado preventivo de cada requerimiento, con evidencia por bloque, OC y proveedor de compra propia, o responsable y aviso a bodega del subcontratista. La descripción ausente se marca como pendiente y el saldo desconocido se muestra por verificar. El estado global de la partida conserva sus reglas. Ver [work-readiness](../openspec/specs/work-readiness/spec.md).

```mermaid
flowchart TD
  A["Revisar ahora o dato nuevo; tick diario propuesto"] --> B["Asignaciones dentro de la ventana"]
  B --> C{"¿Quién suministra?"}
  C -->|"subcontratista"| D{"¿Aviso de recepción a bodega a tiempo?"}
  D -->|"no"| R3["Restricción: sin aviso de recepción"]
  D -->|"sí"| G
  C -->|"constructora"| E{"¿OC cubre lo cubicado?"}
  E -->|"no"| R1["Restricción: sin OC"]
  E -->|"sí"| G{"¿Hay material al inicio de cada bloque?"}
  G -->|"sí, ya en bodega"| V["Verde"]
  G -->|"solo con promesas o falta un dato"| Y["Amarillo"]
  G -->|"no"| R2["Rojo · restricción: faltante por bloque"]
  R1 --> F3["F3"]
  R2 --> F3
  R3 --> F3
  Y --> F3
```

### F3 · Levantar restricciones

Una **restricción** es algo que impide ejecutar la partida en su fecha. Cada tipo tiene un responsable. El agente no decide a quién avisar: lo dice esta tabla.

| Restricción | Va a | Qué hace el agente solo | Prioridad |
|---|---|---|---|
| Partida próxima sin OC (suministra la constructora) | Abastecimiento | Avisa con partida, material, cantidad y fecha límite | P0 |
| OC sin despacho confirmado para el bloque | Proveedor | Pregunta cantidad, fecha y hora | P0 |
| Sin aviso de recepción a bodega (suministra el subcontratista) | Capataz o responsable del subcontratista | Le pide cantidad, fecha y hora de llegada. Con la respuesta, avisa al jefe de bodega | P0 |
| Respuesta ambigua | El mismo responsable | Pide aclaración | P0 |
| No se sabe quién suministra | Administrador | Pide el dato; no contacta a terceros | P0 |
| OC emitida sin aprobar | Administrador | Avisa | P1 |
| Guía no coincide con OC o compromiso | Proveedor y abastecimiento | Avisa la diferencia y recalcula | P1 |
| Stock desconocido o en conflicto | Jefe de bodega | Pide verificación | P1 |
| Cada recepción próxima | Prevencionista de riesgos | Le comunica qué carga llega y cuándo | P1 |
| Sin respuesta en el plazo | Dueño del agente | Recuerda una vez y luego escala | P1 |

| Campo | Contenido |
|---|---|
| **Objetivo** | Que cada restricción tenga responsable, respuesta y cierre antes del bloque en que se necesita el material. |
| **Actor principal** | Agente |
| **Actores secundarios** | Abastecimiento, proveedor, subcontratista, jefe de bodega |
| **Evento que lo activa** | F2 abre una restricción, o llega una respuesta |
| **Información requerida** | Restricción, responsable, línea de OC o requerimiento, primer bloque que necesita el material |
| **Acciones autónomas** | Redactar y enviar por chat una consulta por línea y revisión; interpretar la respuesta; guardar el texto original; avisar a bodega; recalcular (vuelve a F2) |
| **Decisión humana** | Ninguna para preguntar o avisar. Sí para todo lo que cambie el plan (F4) |
| **Excepciones** | Mensaje repetido o más viejo que el vigente; cantidad mayor que el saldo; remitente sin permiso |
| **Resultado** | Restricción resuelta, o faltante confirmado que pasa a F4 |
| **Prioridad** | P0 para las cinco primeras filas |

1. El agente identifica el tipo de restricción y su responsable.
2. Le envía por chat una sola consulta o aviso con partida, material, cantidad y fecha.
3. El responsable contesta en texto libre.
4. El agente convierte la respuesta en tramos de cantidad, fecha y hora, y guarda el mensaje original.
5. Si la respuesta es ambigua, pide aclaración y no cambia nada.
6. Si la respuesta es un aviso de recepción del subcontratista, el agente se lo comunica al jefe de bodega.
7. El motor recalcula. Una promesa no aumenta el stock.
8. Si todas las asignaciones quedan cubiertas, la restricción se cierra. Si no, pasa a F4.

```mermaid
sequenceDiagram
  participant AG as Agente
  participant RE as Responsable
  participant MO as Motor de reglas
  participant BO as Jefe de bodega
  AG->>RE: Consulta única por chat (partida, material, cantidad, fecha)
  RE-->>AG: Respuesta en texto libre
  AG->>AG: Interpreta con IA y guarda el original
  alt Respuesta ambigua
    AG->>RE: Pide aclaración
  else Respuesta clara
    opt Es un aviso de recepción del subcontratista
      AG->>BO: Qué llega, cuánto, qué día y a qué hora
    end
    AG->>MO: Tramos de cantidad, fecha y hora
    MO-->>AG: Cobertura por bloque recalculada
    alt Asignaciones cubiertas
      AG->>AG: Cierra la restricción
    else Sigue faltando
      AG->>AG: Pasa a F4
    end
  end
```

### F4 · Reprogramar con aprobación

| Campo | Contenido |
|---|---|
| **Objetivo** | Que la cuadrilla tenga otra actividad viable si su asignación no tendrá material. |
| **Actor principal** | Jefe de terreno |
| **Actores secundarios** | Subcontratista (confirma), administrador (recibe si escala) |
| **Evento que lo activa** | F3 confirma un faltante que no se resuelve antes del bloque |
| **Información requerida** | Frentes con su liberación y predecesoras, material libre por frente, especialidad y disponibilidad de la cuadrilla |
| **Acciones autónomas** | Buscar alternativas que cumplan todos los controles; explicar por qué descarta las demás; recalcular tras una corrección |
| **Decisión humana** | Jefe de terreno corrige, aprueba o rechaza. Subcontratista confirma o declina |
| **Excepciones** | Ningún frente viable; los datos cambian antes de confirmar; rol sin permiso; confirmación repetida |
| **Resultado** | Plan con versión nueva (asignaciones cambiadas, reserva y avisos), o plan intacto con el motivo registrado |
| **Prioridad** | P0 |

1. El agente muestra el faltante: partida, cuadrilla, bloque y cantidad.
2. Propone frentes de la misma especialidad, con material libre y liberados.
3. El jefe de terreno corrige un dato, rechaza o aprueba.
4. Si corrige, la propuesta anterior se invalida y el agente recalcula.
5. Si aprueba, el agente pide la conformidad al subcontratista por chat. El plan sigue igual.
6. Si el subcontratista confirma y los datos no cambiaron, se crean las asignaciones nuevas, la reserva y los avisos.
7. Si declina o los datos cambiaron, el plan se conserva y el jefe de terreno es informado.

```mermaid
stateDiagram-v2
  [*] --> Propuesta
  Propuesta --> Propuesta: Jefe de terreno corrige y el agente recalcula
  Propuesta --> Cerrada: Rechaza con motivo
  Propuesta --> EsperaConformidad: Aprueba
  EsperaConformidad --> Aplicada: Subcontratista confirma y datos vigentes
  EsperaConformidad --> Propuesta: Datos cambiaron
  EsperaConformidad --> Cerrada: Subcontratista declina
  Aplicada --> [*]
  Cerrada --> [*]
```

### F5 · Registrar el avance

| Campo | Contenido |
|---|---|
| **Objetivo** | Que cada partida muestre su avance real y que el cálculo de materiales use lo que de verdad se ejecutó. |
| **Actor principal** | Jefe de terreno. Es su responsabilidad cargar el parte diario [D2] |
| **Actores secundarios** | Administrador (lee el avance), capataz (informa lo ejecutado, fuera del sistema) |
| **Evento que lo activa** | Cierre de la jornada |
| **Información requerida** | Asignaciones de la jornada; por cada una, cantidad ejecutada y horas hombre |
| **Acciones autónomas** | Preparar el parte con las asignaciones del día; recordar al jefe de terreno si no lo cargó; calcular avance y desviación; recalcular el consumo previsto (vuelve a F2) |
| **Decisión humana** | Los datos del parte son del jefe de terreno. El agente nunca los inventa ni los completa |
| **Excepciones** | Parte sin cargar (avance desconocido, no cero); cantidad ejecutada mayor que el saldo de la partida; corrección de un parte ya cargado (crea una revisión) |
| **Resultado** | Avance físico de la partida actualizado, desviación visible y proyección de material recalculada |
| **Prioridad** | P0 |

1. Al cierre de la jornada, el agente muestra al jefe de terreno las asignaciones del día con su cantidad programada.
2. El jefe de terreno anota lo ejecutado en cada una y las horas hombre.
3. El agente calcula el avance físico de la partida: ejecutado acumulado ÷ cantidad total.
4. Calcula la desviación: ejecutado acumulado − programado acumulado.
5. Lo no ejecutado queda como saldo pendiente. El agente lo muestra; no cambia el plan por su cuenta.
6. El agente recalcula el consumo previsto y vuelve a F2.
7. Si a la hora límite no hay parte, el agente se lo recuerda al jefe de terreno y marca el avance del día como desconocido.

```mermaid
flowchart TD
  A["Cierre de la jornada"] --> B["Agente muestra las asignaciones del día"]
  B --> C{"¿Jefe de terreno cargó el parte?"}
  C -->|"sí"| D["Avance = ejecutado ÷ cantidad total"]
  D --> E["Desviación = ejecutado − programado"]
  E --> F["Saldo pendiente visible; el plan no cambia solo"]
  F --> G["Recalcula consumo y vuelve a F2"]
  C -->|"no, a la hora límite"| H["Agente recuerda al jefe de terreno"]
  H --> I["Avance del día: desconocido, no cero"]
```

### T1 · Control y registro (transversal)

No es un flujo aparte: son tres garantías que se cumplen dentro de F1 a F5.

| Garantía | Cómo se ve | Prioridad |
|---|---|---|
| **Pausa** | El administrador detiene al agente. En pausa no envía, no propone y no aplica nada | P0 |
| **Corrección** | Cualquier dato corregido queda con autor y crea una revisión nueva; la propuesta anterior deja de valer | P0 |
| **Registro** | Por partida: respuesta original, cálculo, propuestas, decisiones y partes diarios, con actor, hora, motivo y versión. Queda guardado en la base de datos | P0 |

### F6 y F7 · Evolución (P2)

| Flujo | Qué haría | Por qué se posterga |
|---|---|---|
| **F6 Cambio de diseño** | Un plano o EETT nuevo cambia la cubicación; el agente muestra qué cubren las OC actuales y qué falta comprar [V] | Necesita leer documentos y comparar versiones. Además corresponde más al Track 1 |
| **F7 Cierre y residuos** | Registrar la recepción de la partida; estimar residuos por consumo; avisar el retiro al responsable [V] | No ayuda a ejecutar la partida a tiempo. Las obligaciones de la Ley REP por actor están sin validar |

## 7. Matriz de autonomía del agente

Guía para arquitectura y desarrollo: cada acción cae en una sola columna.

| Acción | Solo | Con aprobación | Nunca |
|---|:-:|:-:|:-:|
| Validar y enlazar datos | ✔ | | |
| Calcular cobertura por bloque y marcar partidas | ✔ | | |
| Avisar a abastecimiento que falta una OC | ✔ | | |
| Preguntar a un proveedor por un despacho | ✔ | | |
| Pedir al subcontratista su aviso de recepción | ✔ | | |
| Comunicar al jefe de bodega una recepción prevista | ✔ | | |
| Pedir aclaración ante una respuesta ambigua | ✔ | | |
| Interpretar una respuesta y recalcular | ✔ | | |
| Recordar al jefe de terreno el parte diario | ✔ | | |
| Calcular avance y desviación desde el parte diario | ✔ | | |
| Proponer un frente alternativo | ✔ | | |
| Pedir conformidad al subcontratista | | Jefe de terreno | |
| Cambiar asignaciones y reservar material | | Jefe de terreno **y** subcontratista | |
| Avisar el cambio a los involucrados | | Tras ambas conformidades | |
| Emitir, aprobar o modificar una OC | | | ✔ |
| Controlar o exigir la OC de un subcontratista | | | ✔ |
| Cambiar material o proveedor especificado | | | ✔ (lo decide ITO y proyectista) |
| Dar instrucciones a trabajadores de otra empresa | | | ✔ |
| Sumar al stock algo que solo fue prometido o avisado | | | ✔ |
| Completar o inventar un parte diario | | | ✔ |
| Actuar estando en pausa | | | ✔ |

**Qué hace la IA, qué hacen sus herramientas y qué hace el código.** El modelo de lenguaje redacta mensajes, interpreta texto libre y, en la propuesta del caso cero [R] ([`coordinate-material-shortage`](../openspec/changes/coordinate-material-shortage/design.md)), opera mediante un bucle acotado (`maxSteps`) sobre un catálogo cerrado de seis herramientas explícitas que envuelven las funciones deterministas del sistema. Las cuentas, las validaciones, los permisos de servidor y la pausa siguen ejecutándose en código con pruebas, de modo que un error o una inyección al modelo nunca puede alterar el stock ni mover el plan.

El scheduler de [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md) usa una credencial de servicio. El disparador bajo demanda exige sesión de administración, permiso global explícito y origen autorizado. Ambos activan la revisión con el principal técnico y respetan la pausa. Solo las aprobaciones y conformidades humanas requeridas pueden habilitar un cambio de plan.

| Herramienta del agente [R] | Qué ejecuta en código | Autonomía y compuerta |
|---|---|---|
| `contactar_proveedores` | Consulta deduplicada al proveedor por línea y revisión (S3) | Autónoma (`RN9`, `RN11`, `RN18`) |
| `interpretar_respuesta_proveedor` | Extracción de texto libre + validación determinista de tramos (S3) | Autónoma; exige respaldo en el texto, ignora instrucciones ajenas y no sube stock (`RN4`, `RN10`, `RN18`) |
| `evaluar_cuadrillas` | Cálculo puro de cobertura y déficit por bloque horario (S1) | Autónoma de solo cálculo (`RN2`–`RN5`, `RN19`–`RN21`) |
| `redistribuir_carga` | Búsqueda de frente elegible y **recalculado ante corrección de terreno en paso 5** (S4) | Autónoma solo para proponer/recalcular; nunca cambia Plan v1 ni sustituye material (`RN12`, `RN15`, `RN16`, `RN18`) |
| `confirmar_propuesta` | Persistencia transaccional de aprobación de terreno, conformidad de subcontratista y Plan v2 (S4) | **Compuerta humana en servidor:** ignora identidad enviada por el modelo; exige sesión/conformidad verificada de terreno y subcontratista y `agentPaused = false` (`RN13`, `RN14`, `RN15`, `RN18`) |
| `notificar_usuarios` | Avisos internos deduplicados a destinatarios válidos según F3 (S1/S5) | Autónoma para alertas preventivas; condicionada a doble conformidad para cambios de plan (`RN9`, `RN11`, `RN14`, `RN18`) |

**Mejoras del agente vigentes [V].** En [`improve-leadway-agent-chat`](../openspec/changes/archive/2026-12-20-improve-leadway-agent-chat/proposal.md), el agente puede listar las OC propias registradas de la obra en el chat de administración y terreno, filtrando por número, proveedor, material, estado, fecha de emisión o partida, en páginas de 10. Prisma agrega `PurchaseOrderLine.issuedAt` nullable y `Supplier` mantiene `supplierId` como clave con nombre, dirección y teléfono sintéticos en el seed; v1.1 valida la fecha y conserva el ID, mientras la proyección del chat adapta el nombre. Si falta OC propia, puede recomendar a terreno derivar el caso a abastecimiento y proponer que se genere una OC, sin emitirla ni aprobarla. S1 evalúa el caso compartiendo saldo físico libre por material/unidad y descontando reservas ajenas; los tramos de una línea con varios requerimientos se distribuyen según `PurchaseOrderLine.allocations[]`, y una entrega futura sigue siendo proyección. S3 amplía `interpretar_respuesta_proveedor` para contrastar expresiones breves o mal escritas con la consulta, el historial y las aclaraciones vinculadas; referencias y fragmentos extraídos deben aparecer en el original y concordar con la consulta. Expresiones como «el resto» se resuelven contra el saldo abierto vigente y fechas relativas contra el reloj simulado de la obra. Tentativas, exceso, fechas o referencias sin respaldo quedan por aclarar sin reemplazar compromisos confirmados. El original y la clasificación quedan en auditoría; solo tramos de entrega confirmados pasan como `DeliveryCommitment` v1.1 de S3 a S1, mientras saludos no crean tramos y negativas vinculadas avisan al responsable interno sin inferir una entrega ni cambiar stock. `ProviderMessageRecord.contactEventId` enlaza una recepción resuelta con el `AuditEventRecord` de contacto y permite mostrar el texto íntegro solo a su solicitante autenticado. Si hay varios solicitantes posibles, se conserva pendiente; si todas las consultas ambiguas son de una misma persona, el original aparece solo en su chat sin adjudicarlo a una OC. El proveedor recibe una solicitud de OC o material para aclarar la referencia. Para una consulta diaria vinculada inequívocamente a una línea, el responsable autorizado de esa línea recibe el original pendiente y el motivo. Si siguen faltando datos, se muestra el original tal cual a quien solicitó el contacto, junto con lo que requiere aclaración. S3 y S5 guardan cada intento de contacto con una clave estable reservada antes de llamar al canal, el solicitante de sesión o el origen automático, destinatario, asunto, hora y resultado; los envíos aceptados, rechazados y de resultado incierto se recuperan tras reiniciar y no se repetirá automáticamente una acción incierta. Administración y terreno pueden preguntar por historial de proveedor/OC; esa lectura devuelve fecha y estado sin llamar al canal ni mostrar datos personales. El webhook persiste en `ProviderMessageRecord` el texto íntegro, hora y `message.context.id` si existe de cada recepción verificada antes de interpretarla. Las respuestas se asocian primero por una cita saliente confirmada, o por una referencia inequívoca de OC/línea/material; si hay conflicto o más de una posibilidad, no se adjudica el texto a una consulta. Si el agente está en pausa, el original se conserva pendiente; al reiniciar la obra sintética se limpian las recepciones asociadas al caso. Las trazas anteriores sin solicitante se muestran explícitamente como desconocidas. El caso persiste bloqueos, antecedentes, opciones presentadas y suspensión del caso en `AlternativeCaseRecord`; tras cada resultado, terreno puede pedir otra alternativa, agregar evidencia o suspender y reanudar la búsqueda. La revisión común vuelve a comprobar stock, reservas y restricciones antes de devolver opciones, sin cambiar el plan. El cambio expone al agente las solicitudes y respuestas dirigidas a roles internos; el chat y las notificaciones identifican al interlocutor y distinguen una respuesta de una solicitud pendiente o sin respuesta.
La implementación local de `listar_ordenes_compra` comparte el catálogo del turno completo y progresivo, y registra la consulta en `AuditEventRecord`; el servidor inyecta la obra, sesión y cargo, y la herramienta no acepta esos valores del modelo. El catálogo diario permanece separado.

La herramienta `revisar_partidas` llama a `POST /api/reviews` para verificar la revisión, versión del plan y restricciones de la obra en el ciclo diario y antes de planificar con información nueva o desfasada. La herramienta es de solo lectura. La revisión completa conserva el botón de administración y terreno, y su activación mediante el agente queda para un cambio posterior. Las comprobaciones reutilizan el resultado mientras coincidan la revisión y el plan.

Tras una negativa o evidencia nueva, S4 conservará los bloqueos y comparará el plan vigente con opciones de cuadrilla, frente, horario y stock dentro del horizonte de la obra. Terreno verá trabajo recuperado, horas-hombre ociosas, atraso y material por unidad. Podrá pedir otra opción, aportar información, decidir una prioridad o suspender las propuestas de ese caso. Cada opción aplicable exige aprobación de terreno y conformidad de las empresas afectadas que deban autorizar el cambio de su cuadrilla. El destinatario del caso cero es el jefe de terreno según D1 y P5. La priorización del cambio queda por acordar.

## 8. Reglas de negocio

| # | Regla | Origen | Flujo |
|---|---|---|---|
| RN1 | La partida es la unidad que se sigue. Toda alerta, restricción, avance y registro nombra una partida. | [D2] | Todos |
| RN2 | Una OC puede llegar en varias entregas. Eso es normal. Solo hay restricción si falta material al inicio de un bloque. | [V] mentoría 1 | F2 |
| RN3 | Stock disponible = recibido por guía − retirado − reservado. | [V] apuntes del 19 | F2 |
| RN4 | Una promesa o un aviso de entrega no aumenta el stock. Solo cuenta como proyección. | [H] cambio vigente | F2, F3 |
| RN5 | El material se asigna por orden de inicio de bloque, sin contar dos veces una recepción o una reserva. | [D2] | F2 |
| RN6 | Si el subcontratista suministra, su OC no se controla y su ausencia no es faltante. Se exige el aviso de recepción a bodega dentro del plazo. | [D8] | F2, F3 |
| RN7 | Un dato vacío es «desconocido», no cero. No permite marcar verde. | [H] cambio vigente | F1, F2, F5 |
| RN8 | Si dos fuentes discrepan, se muestran ambas y el saldo no se usa hasta que alguien corrija. | [H] cambio vigente | F1 |
| RN9 | Una sola consulta por línea y revisión, aunque se revise varias veces. | [H] cambio vigente | F3 |
| RN10 | Respuesta ambigua o mayor que el saldo: se pide aclaración y no cambia lo confirmado. | [H] cambio vigente | F3 |
| RN11 | Cada restricción va al responsable de la tabla de F3. Sin responsable conocido, se pregunta adentro. | [V] mentoría 2 | F3 |
| RN12 | Un frente alternativo exige misma especialidad, material libre, predecesoras listas, liberación y cuadrilla disponible. | [V] mentoría 1 | F4 |
| RN13 | Mover una cuadrilla exige aprobación del jefe de terreno y conformidad de su empresa. | [V] Ley 20.123, ver mentoría 1 | F4 |
| RN14 | El plan no cambia hasta tener ambas conformidades. Cada cambio crea una versión nueva. | [H] cambio vigente | F4 |
| RN15 | Si los datos cambian, la propuesta vigente deja de valer y se recalcula. | [H] cambio vigente | F4 |
| RN16 | Cambiar lo especificado requiere ITO y proyectista por escrito. El agente no lo propone como ejecutable. | [V] mentoría 1 | F4 |
| RN17 | Ventana de anticipación configurable por obra. Valor de partida: 14 días. | [H] | F1, F2 |
| RN18 | En pausa el agente no envía, no propone y no aplica. | [D1] | T1 |
| RN19 | La unidad de cálculo es la asignación de trabajo: una cuadrilla, un frente, un bloque horario y una cantidad. | [D2] | F2 |
| RN20 | Material de una asignación = cantidad programada × consumo por unidad del requerimiento. | [D2] | F2 |
| RN21 | Una recepción cuenta desde su fecha y hora. Si solo se sabe el día, cuenta desde la jornada siguiente. | [R] por confirmar (P2) | F2 |
| RN22 | El jefe de terreno carga el parte diario al cierre de cada jornada. Si falta, el agente se lo recuerda. | [D2] | F5 |
| RN23 | Avance físico de la partida = ejecutado acumulado ÷ cantidad total. Desviación = ejecutado − programado. | [D2] | F5 |
| RN24 | El saldo no ejecutado se muestra, pero no reprograma asignaciones sin pasar por F4. | [R] | F5 |

## 9. Alcance priorizado del MVP

**Presupuesto:** 10 horas de desarrollo, cinco personas. Los hitos siguen el [plan de trabajo](equipo-hackathon/FRAMEWORK.md) en horas relativas (H0 = inicio).

**Riesgo de alcance.** Con D2 y D8 el P0 pasó de seis a ocho slices y el cálculo es por bloque horario. Diez horas alcanzan solo si S6 y S7 reutilizan lo construido en S3 y S1. El orden de recorte está al final de esta sección.

| Prioridad | Qué entra | Cambio OpenSpec |
|---|---|---|
| **P0** | S0 modelo y datos, S1 tablero, S2 OC preventiva, S3 consulta, S4 doble conformidad, S5 registro y pausa, S6 aviso de recepción, S7 parte diario | `coordinate-material-shortage` (existe, se ajusta), `monitor-partida-readiness` y `record-daily-progress` (nuevos) |
| **P1** | S8 guía contra OC, S9 avisos al prevencionista, OC sin aprobar, escalamiento por silencio, configuración editable | `reconcile-dispatch-receipts` |
| **P2** | S10 documentos, S11 cambio de diseño, S12 cierre y residuos, conector al ERP, migración a Postgres | Un cambio por slice, después del evento |
| **Fuera** | Emitir o aprobar OC, controlar la OC del subcontratista, sustituir materiales, optimización global del plan, pagos, BIM, OCR general, multiobra, Telegram | — |

**Dueños de slice** [R]. El dueño construye su slice completo: datos, reglas, agente y pantalla. Quien recibe, prueba.

| # | Slice | Dueño | La prueba | Hito | Estado |
|---|---|---|---|---|---|
| S0 | Modelo y datos: esquema Prisma, datos de ejemplo, validación de entradas | Nico | Seba | H2 | Pendiente |
| S1 | Tablero de partidas y motor de cobertura por bloque | Seba | Nico (casos esperados) | H4 | Pendiente |
| S2 | OC preventiva: regla y aviso a abastecimiento | Nico | Vichi | H4 | Pendiente |
| S3 | Consulta al proveedor: chat, interpretación y aclaración | Oscar | Vichi (prueba ciega) | H5 | Pendiente |
| S4 | Propuesta, corrección y doble conformidad | Mike | Oscar | H7 | Pendiente |
| S5 | Registro por partida y pausa | Seba | Vichi | H8 | Pendiente |
| S6 | Aviso de recepción del subcontratista a bodega | Oscar | Nico | H8 | Pendiente |
| S7 | Parte diario y avance | Nico | Mike | H8 | Pendiente |
| — | Base de la interfaz: navegación, chat y bandeja a partir del [prototipo](../prototypes/reagenda-chat.html). Para el caso cero [R], el acceso por sesión determina el rol y el selector permite elegir la obra autorizada (§4). | Mike | Todos | H2 | Pendiente |
| — | Guion, prueba ciega, aceptación de cada slice y pitch | Vichi | Equipo | H7 | Pendiente |

**Champions** [D4]. No construyen por capas: cuidan que un tema sea coherente entre slices.

| Champion | Tema | Qué cuida |
|---|---|---|
| Nico | Datos | Un solo esquema y un solo conjunto de datos de ejemplo |
| Seba | Backend e integración | Un solo motor de cobertura; contratos entre slices |
| Mike | Interfaz | Mismos componentes de chat, bandeja y tablero en todos los slices |
| Oscar | IA | Un solo intérprete y sus pruebas; qué hace el agente y qué decide la persona |
| Vichi | Producto | Alcance, recortes, valor para el usuario y pitch |

| Hito | Hora | Cómo se comprueba |
|---|---|---|
| Acuerdo | H0–H1 | Puntos P1–P6 confirmados, esquema y contrato v1.1 acordados |
| Base lista | H2 | Datos de ejemplo guardados en SQLite y base de la interfaz navegable |
| Primera integración | H4 | Tablero con cobertura por bloque y aviso de OC faltante, con datos del ejemplo |
| **Punta a punta** | **H7** | Respuesta nueva del proveedor → faltante por bloque → propuesta → doble conformidad |
| Slices finales | H8 | S5, S6 y S7 integrados. Lo que no funcione dos veces seguidas sale |
| **Cierre de funcionalidades** | **H8:30** | Solo se corrigen fallos |
| Ensayo | H8:30–H10 | Dos corridas desde cero en producción, pitch cronometrado |

**Canal del proveedor y conformidad en el chat** [R]. Propuesta `add-live-multiuser-chat` (sin archivar): Rosa recibe la consulta y responde por **WhatsApp mediante Kapso** (enmienda de D5), y Luis confirma o declina con una tarjeta en `/chat` que crea el plan v2 por la ruta de decisiones. **Datos que salen a terceros:** solo el texto de la consulta y de las respuestas a Rosa (orden de compra, cantidades y fechas sintéticas), hacia Kapso y Meta, al número de un integrante del equipo con su consentimiento. No salen el plan interno ni las propuestas. El guion de Rosa queda como plan B (`LEADWAY_RESPUESTAS_GUIONADAS=true`). Implementado y probado por API el 2026-12-20; faltan la verificación en pantalla, el *webhook* público (túnel o despliegue) y el ensayo con personas reales.

**Informe de Leadway al entrar a la obra** [R]. Propuesta `present-site-manager-briefing`, implementada en local sin publicar y pendiente del acuerdo con Mike y Valentina. `/obras/[workId]` queda en dos apartados: «Leadway», a pantalla completa, y «Partidas», con el tablero actual y una marca cuando cambia una partida. En «Leadway» el isotipo hace de mascota y hay una frase, la decisión con «Aprobar», «Corregir» y «Preguntar en el chat», lo que espera de otros y lo que hizo por su cuenta, plegado. Para que se note que es un agente y no un chat, muestra sus herramientas (Compras, Bodega, Proveedores, Cuadrillas y Avisos), que se encienden cuando las usa, y una etiqueta con su estado.
- Si la obra no tiene revisión en su revisión actual y el agente no está en pausa, Leadway revisa al entrar y muestra en vivo sus pasos reales.
- Si ya revisó, por ejemplo en la corrida de las 07:00, no vuelve a llamar al modelo.
- Las decisiones siguen pasando por la ruta de decisiones, con las dos aprobaciones humanas.
- Antes de implementar se acuerda el aspecto con un prototipo.

**Orden de recorte si falta tiempo.** (1) El recordatorio del parte diario: queda el formulario. (2) La pausa: se explica. (3) S6 se muestra solo como restricción en el tablero, sin conversación. (4) S2 se muestra solo en el tablero. No se recorta la respuesta en vivo, el cálculo por bloque ni la doble conformidad: son la prueba del 30 % de la rúbrica.

**Primeras 4 horas: el caso cero** [R]. El [plan del MVP del caso cero](PLAN-MVP-CASO-CERO.md) adelanta a las primeras 4 horas lo que necesita el caso de §10.1: datos de P-TAB, cálculo por bloque, consulta al proveedor, doble conformidad, registro y pausa. El tablero, S2, S6 y S7 pasan a su tabla de trabajo posterior. Pendiente de acuerdo del equipo.

## 10. Flujo principal de demostración

**Obra ficticia.** Todos los nombres, cantidades y fechas son sintéticos. El caso P-TAB reutiliza los números del [diseño vigente](../openspec/changes/coordinate-material-shortage/design.md), ahora repartidos en bloques. Las demás partidas son una propuesta [R]; Nico fija sus valores. La unidad de trabajo de P-TAB es la plancha instalada (una plancha consumida por plancha instalada, sin merma).

**Personas simuladas** (las del [prototipo de chat](../prototypes/reagenda-chat.html)): Ana (administradora), Carla (jefa de terreno), Marta (jefa de bodega), Paula (jefa de compras), Rosa (proveedora), Luis (subcontratista de muros). Se agrega Diego (subcontratista de pintura) [R]. La fecha simulada de «hoy» es el lunes 14 de diciembre de 2026.

| Partida | Situación | Qué debe mostrar |
|---|---|---|
| **P-TAB** Tabiques pisos 5 y 6 | OC de 120 planchas aprobada, sin despacho confirmado. Stock libre 0. Cuadrilla de Luis | Faltante por bloque tras la respuesta de Rosa |
| **P-CER** Cerámica baños | Empieza dentro de la ventana. Tiene cubicación. La suministra la constructora. No tiene OC. Carga provisional: 60 m² el 22 de diciembre | Aviso a Paula |
| **P-PIN** Pintura muros | La suministra Diego. Empieza el miércoles 16. No hay aviso de recepción a bodega. Carga provisional: 80 m² de muros y 80 litros de pintura | El agente pide el aviso a Diego y se lo pasa a Marta |
| **P-MOL** Molduras piso 2 | En ejecución hoy. Total 200 m, 100 m ejecutados (50 %). Hoy hay 40 m programados. La carga provisional tiene 100 m libres tras 100 m retirados; eso no representa avance físico | Parte diario y avance |

**Asignaciones de P-TAB**

| Asignación | Día y bloque | Cuadrilla | Programado |
|---|---|---|---:|
| A1 | Jueves 17, 08:00–12:00 | Luis | 35 |
| A2 | Jueves 17, 13:00–17:00 | Luis | 30 |
| B1 | Viernes 18, 08:00–12:00 | Luis | 30 |
| B2 | Viernes 18, 13:00–17:00 | Luis | 25 |

**Guion**

| Paso | Qué se muestra | Qué evidencia | ¿Real o simulado? |
|---|---|---|---|
| 1 | Ana carga la obra. El agente valida y guarda la versión 1. | Entrada de información | **Real:** validación y guardado. Simulado: el ERP es un CSV con su formato |
| 2 | «Revisar ahora». El tablero muestra cada partida con su avance y su estado. | Procesamiento y detección preventiva | **Real:** cálculo y revisión manual. **Ensayo local:** el scheduler de `schedule-daily-preventive-analysis` activa la revisión por lote. El ensayo completo con las dos decisiones humanas sigue pendiente |
| 3 | En el chat de Paula: «P-CER empieza el día X y no tiene OC por N». | Acción autónoma | **Real:** regla y redacción. Simulado: Paula |
| 4 | En el chat de Diego: «¿Cuándo llega la pintura de P-PIN? Bodega necesita saberlo». Diego responde con sus palabras. El agente lo interpreta y avisa a Marta: qué llega, cuánto, qué día y a qué hora. | Restricción seguida hasta cerrarla | **Real:** interpretación y aviso |
| 5 | El agente pregunta a Rosa por las 120 planchas de P-TAB. | Acción autónoma | **Real** |
| 6 | Alguien del jurado o Vichi responde como Rosa, con sus palabras: 70 el miércoles 16 y 50 el lunes 21. | Entrada no precargada | **Real:** texto nuevo, no visto por el agente |
| 7 | El agente muestra los dos tramos y el texto original. El motor recalcula: A1 y A2 cubiertas; B1 tiene 5 de 30; B2 tiene 0 de 25. «La cuadrilla de Luis queda sin material el viernes 18 desde las 08:00. Faltan 50». | Razonamiento | **Real:** modelo de lenguaje y motor |
| 8 | El agente propone a Carla mover la cuadrilla de Luis al piso 4 el viernes. | Propuesta | **Real** |
| 9 | Carla corrige: «el piso 4 está bloqueado». La propuesta anterior se invalida y aparece el piso 6. | Intervención humana | **Real** |
| 10 | Carla aprueba. El plan no cambia. Luis recibe la solicitud en su chat y confirma. | Doble conformidad | **Real:** permisos por rol. Simulado: las personas |
| 11 | Plan versión 2: las asignaciones del viernes pasan al piso 6. | Resultado | **Real** |
| 12 | Cierre de la jornada. Carla carga el parte diario de P-MOL: 30 m ejecutados de 40 programados. El avance pasa de 50 % a 65 %, contra 70 % programado. Desviación: −10 m. | Avance | **Real** |
| 13 | Registro de P-TAB: respuesta, cálculo, dos propuestas, dos conformidades, versión. | Trazabilidad | **Real**, guardado en SQLite |
| 14 | Ana pulsa pausa. «Revisar ahora» ya no envía nada. | Cómo se detiene | **Real** |

**Variaciones para el jurado** (paso 6).

| Respuesta de Rosa | Resultado esperado |
|---|---|
| 80 el miércoles 16 y 40 el lunes 21 | B1 tiene 15 de 30; B2 tiene 0 de 25. Faltan 40 |
| 70 el miércoles 16 y 50 el viernes 18 a las 13:00 | Solo B1 queda sin material (5 de 30). B2 queda cubierta |
| «Quizá el lunes» | El agente pide aclaración y no cambia nada |

**Resultado medible del caso** (son números del ejemplo, no ahorros de una obra):

| Indicador | Valor en el caso |
|---|---|
| Días de anticipación del faltante | 4 (se detecta el lunes 14, afecta el viernes 18) |
| Restricciones con responsable identificado | 3 de 3 |
| Bloques de cuadrilla con actividad alternativa acordada | 2 |
| Partidas con avance al día | Las que tienen parte diario cargado |

**Qué decir sobre las simulaciones.** Las personas y el ERP están simulados. «Revisar ahora» inicia la revisión manual; el tick diario global de `schedule-daily-preventive-analysis` se implementó y se ensayó en Compose con modelo simulado. El chat es propio y no envía mensajes fuera de la aplicación. La interpretación, el cálculo, los permisos, el avance y el registro funcionan. La demostración es en vivo y en producción, sin video de respaldo (dato entregado por Mike el 19 de diciembre de 2026). Qué se hace si el modelo de lenguaje falla en vivo está por definir.

**Reparto en la presentación:** Vichi presenta, Mike opera, Nico controla el tiempo y reinicia los datos. La presentación dura 5 minutos, sin contar las preguntas del jurado (dato oficial registrado el 19 de diciembre de 2026; las bases v4 no lo fijan, ver la [ficha de bases](investigacion/01-bases-y-estrategia.md)).

### 10.1 Caso cero: el caso del pitch

**Calendario de la demo ejecutable.** La carga parte el domingo 20 de diciembre de 2026 a las 08:00, hora de Santiago. Rosa promete 70 planchas el miércoles 23 y 50 el martes 29. P-TAB conserva sus cuatro bloques: TB1 y TB2 el jueves 24, TB3 y TB4 el lunes 28. La proyección deja 50 planchas faltantes el 28 y permite proponer la estructura del piso 6 para los dos bloques afectados. P-MOL se programa el 21 y el 22, P-PIN el 22 y P-CER el 30. Las tablas del guion original sirven como referencia de cantidades y secuencia. El [calendario del seed y los mocks](../packages/db/src/contracts/mocks/caso-cero-ptab/README.md) fija las fechas ejecutables.

**Para qué.** Es la versión más simple del flujo de §10 y la que se narra en los 5 minutos de la presentación. Tiene un solo problema: las planchas de P-TAB. No muestra tablero, P-CER, P-PIN ni P-MOL; la demo completa de §10 queda para el recorrido largo. El prototipo es [reagenda-caso-cero.html](../prototypes/reagenda-caso-cero.html).

**Obra ficticia.** Las cantidades y fechas son sintéticas y las mismas de §10. El caso se cuenta por cargos, sin nombres de personas. La fecha simulada de «hoy» es el lunes 14 de diciembre de 2026. El trabajo alternativo, armar la estructura metálica de los tabiques del piso 6, es un dato propuesto [R]; Nico fija los perfiles disponibles.

**Cargos simulados:** administrador de obra, jefe de terreno, jefe de bodega, proveedor de planchas y subcontratista de tabiques. El equipo los interpreta; el jurado solo observa.

| Partida | Situación | Qué debe mostrar |
|---|---|---|
| **P-TAB** Tabiques pisos 5 y 6 | OC de 120 planchas aprobada, sin despacho confirmado. Stock libre 0. Cuadrilla del subcontratista de tabiques. Perfiles para el piso 6 en bodega | Faltante por bloque tras la respuesta del proveedor y un trabajo que no use planchas |

**Tipos de documento que usa el caso**

| Tipo de documento | Descripción | Quién lo genera |
|---|---|---|
| EETT | Especificaciones técnicas del proyecto. Dicen qué material y qué calidad lleva cada partida: aquí, planchas de yeso-cartón y perfiles metálicos. | Oficina técnica |
| Cubicación | Cálculo de cuánto material necesita cada partida y cada frente, a partir de los planos y las EETT. Es la base contra la que se cruza todo lo demás. | Oficina técnica |
| Programa semanal | Plan de la semana: qué cuadrilla trabaja en qué frente, en qué bloque horario y cuánto debe avanzar. | Jefe de terreno |
| OC | Orden de compra en el ERP: material, cantidad, proveedor y fecha de entrega pedida. | Abastecimiento la genera y el administrador de obra la aprueba |
| Guía de despacho | Documento que acompaña cada entrega: qué llegó, cuánto y cuándo. Solo la guía suma stock en bodega. | La emite el proveedor; el jefe de bodega la recibe y la registra en el ERP |
| Nómina de cuadrillas | Lista de cuadrillas con su empresa, cuántas personas tiene y qué sabe hacer. | Jefe de terreno, con los datos de cada subcontrato |
| Mensaje del chat | Respuesta en texto libre de un cargo: el compromiso del proveedor, la corrección del jefe de terreno o la conformidad del subcontratista. | Cada cargo, dentro de la aplicación |
| Registro de la partida | Historial que guarda el agente: quién dijo o decidió qué y a qué hora. | Leadway |

Los datos de estas tablas son sintéticos y propuestos [R]; Nico fija los valores finales. Los bloques usan los horarios provisionales de P1: mañana de 08:00 a 12:00 y tarde de 13:00 a 17:00.

**Cubicación: la guía principal.** El agente parte de la cubicación y cruza todo contra ella: cuánto necesita cada frente, qué OC lo cubre, cuándo se comprometió la entrega y qué entró por guía.

| Partida | Frente | Material | Cubicado | Se usa en | OC |
|---|---|---|---:|---|---|
| P-TAB | Piso 5 norte | Planchas de yeso-cartón | 65 | TB1 (35) y TB2 (30), jueves 17 | OC-1043 |
| P-TAB | Piso 5 sur | Planchas de yeso-cartón | 55 | TB3 (30) y TB4 (25), viernes 18 | OC-1043 |
| P-TAB | Piso 5 | Perfiles (montantes y canales) | — | Estructura ya armada: la predecesora está lista | — |
| P-TAB | Piso 4 | Perfiles (montantes y canales) | 180 | Estructura, semana del 28 | OC-1038 |
| P-TAB | Piso 6 | Perfiles (montantes y canales) | 200 | Estructura, semana del 28 | OC-1038 |

**OC, entrega y guía de despacho** (al lunes 14 a las 8:00).

| OC | Material | Cantidad | Entrega comprometida | Guía de despacho | Recibido | Stock libre |
|---|---|---:|---|---|---:|---:|
| OC-1043 | Planchas de yeso-cartón | 120 | Sin confirmar. Tras el paso 3: 70 el miércoles 16 y 50 el lunes 21 | Ninguna todavía | 0 | 0 |
| OC-1038 | Perfiles (montantes y canales) | 380 | Entregada completa | GD-5521, jueves 10, 10:30 | 380 | 380 |

La respuesta del proveedor cambia la proyección, pero no el stock: solo una guía suma inventario (RN3 y RN4). Por eso el viernes se puede trabajar con perfiles y no con planchas.

**Cuadrillas y competencias.** El código de cada cuadrilla es el prefijo de sus asignaciones: TB1 es el primer bloque de la cuadrilla de tabiques. En §10, TB1 a TB4 se llaman A1, A2, B1 y B2.

| Código | Cuadrilla | Empresa | Personas | Sabe hacer | En el caso |
|---|---|---|---:|---|---|
| TB | Tabiques | Subcontratista de tabiques | 4 | Estructura metálica (montantes y canales), instalación de planchas de yeso-cartón y aislación | Se queda sin planchas el viernes. Puede armar estructura: misma especialidad, distinto material |
| EL | Eléctricos | Subcontratista eléctrico | 3 | Canalización y cableado | Todavía trabaja en el piso 4. Por eso el piso 4 no está liberado para tabiques |
| TE | Terminaciones | Constructora | 3 | Molduras, huinchado y pintura | No participa: no tiene la competencia de tabiques |

**Bloques de trabajo de la cuadrilla de tabiques (TB)**

| Asignación | Día y bloque | Plan versión 1 | Plan versión 2 (tras el paso 7) |
|---|---|---|---|
| TB1 | Jueves 17, 08:00–12:00 | Piso 5 norte: instalar 35 planchas | Sin cambio |
| TB2 | Jueves 17, 13:00–17:00 | Piso 5 norte: instalar 30 planchas | Sin cambio |
| TB3 | Viernes 18, 08:00–12:00 | Piso 5 sur: instalar 30 planchas (solo hay 5) | Piso 6: armar estructura, 100 perfiles |
| TB4 | Viernes 18, 13:00–17:00 | Piso 5 sur: instalar 25 planchas (hay 0) | Piso 6: armar estructura, 100 perfiles |
| TB5 | Martes 22, 08:00–12:00 | Sin asignar | Cuadrilla TB: piso 5 sur, instalar 30 planchas (lo que era TB3) |
| TB6 | Martes 22, 13:00–17:00 | Sin asignar | Cuadrilla TB: piso 5 sur, instalar 25 planchas (lo que era TB4) |

**Qué se corre al martes 22.** La instalación de planchas del piso 5 sur (TB3 y TB4 del viernes) pasa a TB5 y TB6 del martes 22. La sigue haciendo la cuadrilla TB, la misma de tabiques: ninguna otra cuadrilla sabe instalar planchas. Se corre al martes porque el proveedor no dio hora para el lunes 21, así que esa entrega cuenta desde el martes (RN21). El viernes, la cuadrilla TB adelanta en TB3 y TB4 la estructura del piso 6, que estaba para la semana del 28.

**Bloques de trabajo de las otras cuadrillas.** Siguen su plan y el caso no las mueve. Explican por qué el piso 4 no sirve como alternativa y por qué la cuadrilla de terminaciones no puede cubrir los tabiques.

| Asignación | Cuadrilla | Día y bloque | Plan (versiones 1 y 2) | Qué significa para el caso |
|---|---|---|---|---|
| EL1 | Eléctricos | Jueves 17, 08:00–12:00 | Piso 4: canalización | El piso 4 sigue ocupado |
| EL2 | Eléctricos | Jueves 17, 13:00–17:00 | Piso 4: canalización | El piso 4 sigue ocupado |
| EL3 | Eléctricos | Viernes 18, 08:00–12:00 | Piso 4: cableado | La cuadrilla de tabiques no puede entrar al piso 4 el viernes |
| EL4 | Eléctricos | Viernes 18, 13:00–17:00 | Piso 4: cableado. Al terminar, el piso 4 queda liberado para tabiques | El piso 4 queda libre recién el lunes 21 |
| TE1 | Terminaciones | Jueves 17, 08:00–12:00 | Piso 2: molduras, 20 m | Sin cambio |
| TE2 | Terminaciones | Jueves 17, 13:00–17:00 | Piso 2: molduras, 20 m | Sin cambio |
| TE3 | Terminaciones | Viernes 18, 08:00–12:00 | Piso 2: molduras, 20 m | Sin cambio |
| TE4 | Terminaciones | Viernes 18, 13:00–17:00 | Piso 2: molduras, 20 m | Sin cambio |

El material de los eléctricos y de terminaciones no forma parte del caso cero.

**Guion**

| Paso | Qué se muestra | Tipo de documento | Qué evidencia | ¿Real o simulado? |
|---|---|---|---|---|
| 1 | La corrida global diaria a las 07:00 (`America/Santiago`) inicia el análisis preventivo; en el caso cero se observa el aviso al jefe de terreno sobre las 120 planchas del jueves y el viernes sin despacho confirmado. | EETT, cubicación, programa semanal, OC y guía de despacho | Detección preventiva | **Verificado en local:** BullMQ envía un `POST` autenticado por lote. La API enumera todos los `Work` y devuelve un resultado por obra. «Revisar ahora» sigue siendo manual e independiente |
| 2 | El agente pregunta al proveedor por las 120 planchas, con el número de la OC. | OC | Acción autónoma | **Real** |
| 3 | Un integrante del equipo responde como proveedor, escribiendo en vivo: 70 el miércoles 16 y 50 el lunes 21. El jefe de bodega recibe un aviso: el despacho viene incompleto. | Mensaje del proveedor | Entrada no precargada | **Real:** texto escrito en vivo, no guardado en la aplicación. Simulado: el proveedor |
| 4 | El agente muestra los dos tramos y el texto original. El motor recalcula: TB1 y TB2 cubiertas; TB3 tiene 5 de 30; TB4 tiene 0 de 25. Faltan 50. Propone al jefe de terreno que el viernes la cuadrilla de tabiques arme la estructura metálica de los tabiques del piso 4: no usa planchas y los perfiles están en bodega. | Cubicación, programa semanal, guía de despacho y nómina de cuadrillas | Razonamiento y propuesta | **Real:** modelo de lenguaje y motor |
| 5 | El jefe de terreno corrige: «el piso 4 no se puede, faltan los eléctricos». La propuesta se invalida y aparece la estructura del piso 6. El jefe de terreno aprueba. El plan no cambia. | Programa semanal y mensaje del jefe de terreno | Intervención humana | **Real** |
| 6 | El subcontratista de tabiques recibe la solicitud en su chat y confirma por su cuadrilla. | Mensaje del subcontratista | Doble conformidad | **Real:** permisos por rol. Simulado: los cargos |
| 7 | Plan versión 2: TB3 y TB4 pasan a la estructura del piso 6. Las planchas del piso 5 sur se corren al martes 22 y las instala la misma cuadrilla TB (TB5 y TB6). | Programa semanal | Resultado | **Real** |
| 8 | El agente abre un chat con el jefe de terreno, el subcontratista y el jefe de bodega. Acuerdan: bodega sube los perfiles el jueves antes de las 17:00 y la cuadrilla empieza el viernes a las 8:00. | Mensajes del chat | Coordinación | **Simulado:** el chat combinado no está en el P0 [R] |
| 9 | El administrador de obra ve el registro de P-TAB (respuesta, cálculo, dos propuestas, dos conformidades, versión) y pulsa pausa. Desde ahí el agente no envía nada. | Registro de la partida | Trazabilidad y cómo se detiene | **Real**, guardado en SQLite |

En la demo, las EETT, la cubicación, el programa semanal, las OC, las guías de despacho y la nómina de cuadrillas son archivos CSV con datos inventados. Los mensajes del chat se escriben en vivo dentro de la aplicación.

**Primera entrega de cuatro horas [R].** [Coordinación](../openspec/changes/coordinate-material-shortage/design.md) carga y valida los datos sintéticos estructurados de P-TAB en S0. [Vigilancia](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/design.md) consume esa revisión con el contrato v1.1 y prueba por API el cálculo y el aviso a terreno por OC-1043 al pulsar «Revisar ahora». El aviso se deduplica por revisión y respeta la pausa. El tick diario global, el POST por lote y los resultados por obra se verificaron en Compose con datos sintéticos y modelo simulado y se registran en [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md). Para demostrar el patrón agéntico en el caso cero, [coordinación](../openspec/changes/coordinate-material-shortage/design.md) propone además envolver S3, S1, S4 y los avisos en seis herramientas explícitas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga` incluida la corrección del paso 5, `confirmar_propuesta` con compuerta humana de servidor y `notificar_usuarios`) dentro de un bucle acotado con traza auditable en S5 (`AuditEventRecord`), pendiente de implementación (plan `2.6`). El tablero queda para después de H4 y el análisis de adjuntos se propone para S10.

**Búsqueda de frente en el motor (plan 3.1).** Con la evaluación de ejemplo de TB3 y TB4, el motor recomienda el piso 4 porque sus dos bloques requieren 180 perfiles frente a 200 del piso 6. Si el piso 4 figura bloqueado en los datos de entrada, recomienda el piso 6 si cumple las condiciones. Ante empate, requerimientos distintos o falta de un frente viable, entrega los motivos a terreno. La búsqueda conserva el plan y el stock. La [prueba de integración local](../packages/db/src/s4/persist-conformity.test.mjs) carga P-TAB en SQLite, pasa los compromisos sintéticos por el adaptador de S3 y alimenta S4 con la salida real de cobertura de S1. Con el segundo tramo sin hora, afecta TB3 y TB4 (50 planchas faltantes). Con entrega a las 13:00 del viernes, afecta solo TB3 (25 faltantes). Ambas propuestas conservan el plan v1. Quedan pendientes la conexión a la aplicación, la prueba por API y la aceptación de Seba.

**Revisión de terreno (plan 3.2).** La lógica de S4 entrega la propuesta con su motivo. Si terreno informa el bloqueo del piso 4, la revisión de datos avanza, la propuesta original queda invalidada y aparece el piso 6 si es viable. Se registra el motivo en el resultado de la decisión. El rechazo cierra la propuesta y la aprobación vigente deja el caso a la espera del subcontratista. El plan sigue en versión 1 y el stock se conserva. La lógica está probada con el faltante de ejemplo. La bandeja y el guardado de la decisión quedan conectados por `add-case-zero-backoffice`. Queda pendiente la aceptación de Oscar.

**Doble conformidad (plan 3.3).** Con el mismo ejemplo, la lógica prepara la solicitud para el subcontratista de la cuadrilla TB tras la aprobación de terreno. Su confirmación vigente genera la versión 2 con TB3 y TB4 en la estructura del piso 6. Cada bloque conserva su horario y queda con 100 perfiles reservados. Una confirmación repetida sobre el estado aplicado deja la versión 2. Si el subcontratista declina, terreno recibe el aviso para la bandeja y el plan se conserva. Las pruebas cubren la lógica. La entrega del aviso y el guardado en SQLite dependen de la integración con el registro y la bandeja.

**Aceptación de S4.** Si hay empate, terreno elige un frente viable antes de aprobar. Una pausa bloquea incluso el reintento de una confirmación ya aplicada. El guardado en SQLite de la conformidad se probó con dos confirmaciones de la misma propuesta en espera: solo una actualiza la versión, las reservas y el registro, y una pausa antes de guardar conserva la versión anterior. Queda por conectar ese guardado al flujo desde la bandeja y el cálculo real.

**Incremento de S1 y S7.** El cálculo de cobertura informa déficit conjunto de demandas simultáneas sin adjudicar el saldo; S4 espera la decisión de terreno. La carga CSV de S0 contiene las cuatro partidas. La revisión de P-TAB persiste en SQLite un único aviso a terreno por tipo, obra, partida, material y revisión, respeta la pausa y registra el hecho. «Revisar ahora» ejecuta esa revisión y el chat muestra el aviso a su destinatario. El tablero consume el avance de S7 por partida. Para HU-11, el parte de P-MOL registra 100 m del 11 de diciembre y 30 m de los 40 programados el 14: muestra 130/200 (65 %), desviación −10 m, 10 m pendientes del día y 70 m del total, sin modificar plan ni inventario. API y cálculo tienen pruebas unitarias; no se ha hecho verificación visual en navegador. El recordatorio automático de parte ausente continúa propuesto en `record-daily-progress`.

**Variaciones que ensaya el equipo** (paso 3): las mismas de §10. Si el proveedor escribe «quizá el lunes», el agente pide aclaración y no cambia nada.

**Resultado medible del caso** (son números del ejemplo, no ahorros de una obra):

| Indicador | Valor en el caso |
|---|---|
| Días de anticipación del faltante | 4 (se detecta el lunes 14, afecta el viernes 18) |
| Bloques de cuadrilla con actividad alternativa acordada | 2 (TB3 y TB4) |
| Acuerdos escritos entre terreno, bodega y subcontratista | 1 |
| Cambios de plan sin doble conformidad | 0 |

**Qué decir sobre las simulaciones.** Las mismas de §10. Además, el chat combinado del paso 8 es una maqueta: no está en el P0.

**Reparto en la presentación:** el mismo de §10. La demo del caso cero ocupa de 0:50 a 3:20 del [guion del pitch](../prototypes/index.html#pitch).

## 11. Dependencias entre integrantes

Las dependencias son entre slices [D4].

```mermaid
flowchart LR
  S0["S0 Modelo y datos · Nico"] --> S1["S1 Tablero y cobertura · Seba"]
  S0 --> S2["S2 OC preventiva · Nico"]
  UI["Base de interfaz y chat · Mike"] --> S3["S3 Consulta al proveedor · Oscar"]
  S1 --> S3
  S3 --> S4["S4 Doble conformidad · Mike"]
  S1 --> S4
  S3 --> S6["S6 Aviso de recepción · Oscar"]
  S1 --> S7["S7 Parte diario · Nico"]
  S4 --> S5["S5 Registro y pausa · Seba"]
```

| Pieza compartida | La produce | La consumen | Bloquea si falta |
|---|---|---|---|
| Esquema y datos de ejemplo | S0 (Nico) | Todos | Todo |
| Base de la interfaz y chat | Mike | S2, S3, S4, S6, S7 | Los slices con conversación |
| Motor de cobertura por bloque | S1 (Seba) | S3, S4, S6, S7 | El recálculo |
| Intérprete de respuestas | S3 (Oscar) | S6 | El aviso de recepción |
| Registro de eventos | S5 (Seba) | Todos | La trazabilidad; cada slice guarda sus eventos desde el inicio con el mismo formato |

**Bloqueos previsibles.** (1) Sin esquema y contrato v1.1 en H1 nadie puede trabajar en paralelo. (2) Hasta H4 los slices S3 y S4 avanzan con una respuesta de ejemplo del motor. (3) La clave y el permiso para usar el modelo de lenguaje deben estar resueltos en H1. (4) Instalar dependencias (Next.js, Prisma y otras) requiere autorización según [AGENTS](../AGENTS.md).

## 12. Preguntas pendientes para el mentor técnico

Especialidad: agentes, IA y modelos de lenguaje.

1. Para el caso cero se propone [R] pasar del flujo fijo a un agente con un catálogo cerrado de seis herramientas acotadas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta` con compuerta humana de servidor y `notificar_usuarios`) y traza en S5. ¿Cómo calibrar `maxSteps`, prompts y validación de compuertas para demostrar autonomía real sin arriesgar la demo en vivo?
2. Para convertir una respuesta libre en cantidad, fecha y hora, ¿cómo decidimos de forma confiable cuándo abstenerse y pedir aclaración?
3. ¿Cuál es el mínimo conjunto de pruebas creíble para la interpretación en un día? ¿Cuántos mensajes y qué casos?
4. El texto del proveedor o del subcontratista es entrada no confiable. ¿Qué defensa mínima recomiendas contra instrucciones escondidas en el mensaje?
5. El seguimiento («volver a preguntar si no contestan», «recordar el parte diario») necesita estado y tiempo. ¿Qué patrón simple sirve para la demo y cuál para una empresa?
6. ¿Qué modelo y configuración recomiendas por latencia y costo? ¿Qué respaldo usar si la API falla en vivo?
7. Para leer una EETT larga después del evento, ¿cómo diseñar la extracción y la revisión humana para que un error no llegue a una compra?
8. ¿Qué debe guardar el registro para que una decisión del agente sea auditable (entrada, versión del modelo, salida, regla aplicada)?

## 13. Trazabilidad entre flujos originales y consolidados

| Flujo original | Queda en | Tipo | Prioridad |
|---|---|---|---|
| Creación y configuración de obra | F1 | Fusionado | P0 mínimo, P1 editable |
| Carga y validación documental | F1 | Fusionado | P0 con CSV, P2 con documentos |
| Cuadratura de disponibilidad de materiales | F2 | Fusionado | P0 |
| Monitoreo preventivo de partidas | F2 | Fusionado | P0 |
| Gestión de restricciones | F3 | Fusionado | P0 |
| Confirmación preventiva con proveedores | F3 | Fusionado | P0 |
| Coordinación de despachos y bodega | F3 (aviso de recepción en P0; guía, stock y prevencionista en P1) | Fusionado | P0 y P1 |
| Gestión de subcontratistas | F3 (aviso de recepción) y F4 (conformidad) | Repartido | P0 |
| Reprogramación de actividades | F4 | Se mantiene | P0 |
| Seguimiento de avances | F5 | Se mantiene | P0 |
| Rectificación de planimetría y EETT | F6 | Subflujo de F1 → F2 | P2 |
| Evaluación de mermas, pérdidas y reciclaje | F7 | Independiente | P2 |
| Recepción y cierre de partidas | F7 | Independiente | P2 |
| Trazabilidad de acciones del agente | T1 | Transversal | P0 |

Ningún flujo original se elimina. Once quedan dentro de cinco flujos base y uno transversal; tres pasan a evolución.

## 14. Propuesta de capacidades y cambios para OpenSpec

Las [especificaciones vigentes](../openspec/specs/) registran el comportamiento verificado. El cambio `schedule-daily-preventive-analysis` se archivó con la evidencia local tras sincronizar [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md).

**Capacidades**

| Capacidad | Estado | Qué se agrega | Flujo |
|---|---|---|---|
| `worksite-inputs` | Existe en el cambio vigente | Etapa y partida; asignaciones de trabajo por bloque; requerimiento con consumo y quién suministra; estado de la OC; reinicio controlado de la obra sintética a versión 1 (`coordinate-material-shortage`) | F1 |
| [`work-readiness`](../openspec/specs/work-readiness/spec.md) | Vigente [V] | Cobertura por bloque y estado por partida y material, con descripción técnica, evidencia de stock y faltantes, OC y proveedor o responsable y aviso de recepción | F2, F4 |
| [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md) | Vigente [V] | Tick global diario a las 07:00 `America/Santiago` con resultado por obra. Activación bajo demanda desde Administración con permiso explícito y resumen por estado. | F2, T1 |
| `supply-confirmation` | Existe | Enrutamiento por tipo de restricción; aviso a abastecimiento; aviso de recepción del subcontratista y comunicación a bodega; hora en los tramos | F3 |
| `decision-center` | Existe | Pausa del agente; registro agrupado por partida; dueño según D1 | F4, T1 |
| `progress-tracking` | Nueva, P0 | Parte diario, avance físico, desviación y recordatorio | F5 |
| `dispatch-reconciliation` | Nueva, P1 | Guía contra OC y compromiso; avisos al prevencionista | F3 |
| `worksite-documents` | Propuesta P2, S10 | Clasificación, extracción y vínculos sugeridos para EETT y cubicación con evidencia y revisión humana. La comparación de revisiones de diseño corresponde a F6 | F1 |
| `partida-closeout` | Nueva, P2 | Recepción de partida y residuos | F7 |

**Cambios**

| Cambio | Prioridad | Slices | Contenido |
|---|---|---|---|
| `coordinate-material-shortage` | P0 · existe | S0, S3, S4, S5 | Ajustar: partida y asignaciones por bloque en plan, evaluación y registro; dueño según D1; responsables por slice según D4; chat propio y SQLite según D5 y D6 |
| [`improve-leadway-agent-chat`](../openspec/changes/archive/2026-12-20-improve-leadway-agent-chat/proposal.md) | P1 · vigente [V] | S0/S2, S3, S4, S5 · consume S1 | Listado de OC propias, interpretación y conservación del original, historial de WhatsApp, revisión por `/api/reviews` y comparación iterativa de planes tras bloqueos o información nueva |
| [`describe-materials-per-work-item`](../openspec/changes/archive/2026-12-20-describe-materials-per-work-item/proposal.md) | P0 · archivado [V] | S0, S1 y bandeja | `technicalDescription` nullable por `MaterialRequirement`; `materials[]` por requerimiento en S1; proveedor adaptado desde `Supplier`; tarjeta de obra con cantidad, estado y evidencia. Persistencia, contratos, evaluación y adaptación tienen pruebas; Playwright verificó la ruta autenticada `/obras/OBRA-CASO-CERO` con SQLite sintético y medición sin fallos en cinco tamaños. Vigente en [`work-readiness`](../openspec/specs/work-readiness/spec.md). |
| [`monitor-partida-readiness`](../openspec/changes/archive/2026-12-20-monitor-partida-readiness/proposal.md) | P0 · archivado; vigente en `work-readiness`, `supply-confirmation` y `demo-role-access` | S1, S2, S6; consume S7 | Cobertura por bloque, tablero de cuatro partidas, avisos deduplicados por revisión y entrega anunciada. Usa la pausa de S5. El parte productor y sus recordatorios pertenecen a `record-daily-progress`; aquí se implementó la persistencia/API mínima que permite consumir el avance en S1. La revisión visual en navegador y la revisión humana de cierre se omitieron por instrucción del usuario. |
| [`run-daily-analysis-on-demand`](../openspec/changes/archive/2026-12-20-run-daily-analysis-on-demand/proposal.md) | P0 · archivado [V] | Administración e integración | La cuenta de administración con permiso global inicia el lote preventivo desde «Analizar todas las obras». El panel presenta totales de obras completadas, pausadas y fallidas y permite volver a intentar si el resultado queda sin confirmar. Las decisiones sobre el plan siguen sujetas a aprobación de terreno y conformidad de la empresa responsable. |
| [`schedule-daily-preventive-analysis`](../openspec/changes/archive/2026-12-20-schedule-daily-preventive-analysis/proposal.md) | P0 · archivado [V] | S1, S3, S4; integración y operación | BullMQ programa el tick global a las 07:00 `America/Santiago`; un único `POST` autenticado por lote activa el análisis de todos los registros `Work`. La API responde por obra y conserva pausa, deduplicación y compuertas humanas. El ensayo completo de coordinación sigue pendiente. El resumen diario es un dato de intercambio. |
| `record-daily-progress` | P0 · nuevo | S7 | Parte diario, avance, desviación, recordatorio |
| [`add-demo-role-login`](../openspec/changes/archive/2026-12-19-add-demo-role-login/proposal.md) | P0 archivado [R] | Acceso transversal | Pantalla de inicio con correo electrónico y contraseña, sesiones y permisos en las API actuales de lectura, carga y reinicio de obra |
| [`open-single-worksite`](../openspec/changes/archive/2026-12-20-open-single-worksite/proposal.md) | P1 · archivado [R]; vigente en `case-zero-backoffice` | Interfaz | Entrada directa al panel cuando la sesión tiene una sola obra; selector solo con dos o más |
| [`add-demo-quick-login`](../openspec/changes/archive/2026-12-20-add-demo-quick-login/proposal.md) | P1 · archivado [R]; vigente en `demo-role-access` | Acceso transversal | Tarjetas de acceso con un clic por persona del caso cero, solo con `LEADWAY_DEMO_LOGIN=true`; reutiliza el inicio de sesión con correo y contraseña |
| [`add-case-zero-backoffice`](../openspec/changes/archive/2026-12-19-add-case-zero-backoffice/proposal.md) | P0 · archivado [R]; vigente en `case-zero-backoffice` | Interfaz | Selección de la obra autorizada y vistas de P-TAB para administración y terreno |
| `reconcile-dispatch-receipts` | P1 · nuevo | S8, S9 | Guía contra OC, stock por verificar, aviso al prevencionista |
| [`ingest-worksite-documents`](../openspec/changes/ingest-worksite-documents/proposal.md) | P2 · propuesto [R] | S10 | Sugerencias documentales revisadas por oficina técnica y entregadas como borrador a S0. Depende de acordar con S0 la identidad y la versión del archivo. |
| `reassess-design-change` · `track-partida-closeout` | P2 | S11–S12 | Después del evento |

El [diseño de coordinación](../openspec/changes/coordinate-material-shortage/design.md) recoge D5 y D6. El chat usa bandejas internas y el registro persiste en SQLite con Prisma.

La capacidad vigente sincronizada desde `monitor-partida-readiness` usa `InternalNotice` de [schema.prisma](../packages/db/prisma/schema.prisma) para persistir el destinatario y la revisión de cada aviso. La bandeja proyecta avisos con [inbox.schemas.ts](../packages/app-web/src/lib/contracts/inbox.schemas.ts), que reutiliza fechas validadas en [v1.1.schemas.ts](../packages/app-web/src/lib/contracts/v1.1.schemas.ts); el chat reconstruye mensajes desde `InternalNotice` y `AuditEventRecord`. La confirmación de llegada de Diego no crea una `Receipt` ni cambia `InventoryRecord`: S6 comunica el aviso a Marta y solo S0 registra una recepción efectiva. Para el avance, S7 persiste `DailyProgressReport` y `DailyProgressEntry` en Prisma. `POST /api/progress` valida la entrada y salida con [progress.schemas.ts](../packages/app-web/src/lib/contracts/progress.schemas.ts); el resumen interno entrega `progress` y `deviation` al contrato v1.1 de S1. `v1.1.schemas.ts` valida esos campos, pero no representa ni persiste el parte diario. Las líneas relacionan una asignación del plan y el servicio vuelve a comprobar actor, obra, jornada y valores; ni plan ni stock se actualizan.

**Contrato v1 → v1.1.** El acuerdo toma como referencia de persistencia [schema.prisma](../packages/db/prisma/schema.prisma) y como validación de intercambio [v1.1.schemas.ts](../packages/app-web/src/lib/contracts/v1.1.schemas.ts); el [diseño de coordinación](../openspec/changes/coordinate-material-shortage/design.md) relaciona ambos y señala los datos sin modelo. Las ampliaciones se acuerdan entre quien produce y quien consume. Los nombres siguen la tabla de [asignaciones de trabajo](ASIGNACIONES-DE-TRABAJO.md#modelo-conceptual). `workId` es la obra; `workItemId` es la partida. La pertenencia del requerimiento a la partida de la asignación está pendiente de verificar.

| Intercambio | Campo nuevo | Para qué |
|---|---|---|
| Plan | `stageId`, `workItemId`, `totalQuantity`, `unit` | Seguir la partida y su avance |
| Plan | `assignmentId`, `crewId`, `requirementId`, `specialty`, `date`, `startTime`, `endTime`, `plannedQuantity` | Cálculo por bloque (RN19) y separación de actividades con distinto material en la misma partida (`P-TAB`: planchas vs perfiles) |
| Requerimiento | `requirementId`, `materialId`, `consumptionPerUnit`, `suppliedBy` (constructora o subcontratista) | RN20, RN6 y enlace inequívoco con `Plan` y OC |
| Abastecimiento | `orderStatus` (sin OC, emitida, aprobada); `time` opcional en cada tramo | Regla de OC faltante y RN21 |
| Aviso de recepción | `noticeId`, `workItemId`, `materialId`, `quantity`, `date`, `time`, `notifiedBy`, `status` | RN6 |
| Avance | `reportId`, `date`, `reportedBy`, `status`; por línea `assignmentId`, `executedQuantity`, `manHours` | RN22 y RN23 |
| Evaluación | `workItemId`, `readiness`, `progress`, `deviation`, `shortages[]` con `assignmentId` y cantidad, `concurrentDemands[]` para déficit conjunto sin reparto, `restrictions[]` con tipo y responsable | Tablero y enrutamiento; S4 espera decisión de terreno ante reparto pendiente |
| Control | `agentPaused`, `anticipationDays`, `receiptNoticeDays`, `dailyReportDeadline` | RN17, RN18, puntos P3 y P4 |

**Contrato de activación diaria [V].** [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md) define una petición estricta sin identidad de actor y una respuesta con estado por `workId`; los tipos compartidos están en [`v1.1.ts`](../packages/db/src/contracts/v1.1.ts) y la validación Zod en [`v1.1.schemas.ts`](../packages/app-web/src/lib/contracts/v1.1.schemas.ts). `Work` de [`schema.prisma`](../packages/db/prisma/schema.prisma) es la fuente para enumerar obras y consultar la pausa; el job y su resumen no tienen modelo persistente nuevo. `InternalNotice` y `AuditEventRecord` conservan los efectos de negocio existentes. El contrato está implementado y se verificó en la ruta interna en Compose.

**Disparador global desde Administración [V].** `POST /api/admin/daily-analysis` exige una sesión vigente de administración, un `DemoAccount.actorId` habilitado en el servidor y el origen configurado de la aplicación. Reutiliza la petición `{}` y el resultado por obra del contrato diario. El esquema de [Administración](../packages/app-web/src/lib/contracts/admin-daily-analysis.schemas.ts) valida los tres totales derivados, que se devuelven solo para esa solicitud. «Revisar ahora» sigue disponible para la obra de la sesión. El ensayo con SQLite usó obras sintéticas y un modelo simulado.

**Requisitos nuevos** (redacción en formato OpenSpec; sus escenarios son las historias de la sección 15).

| Capacidad | Requisito | Historias |
|---|---|---|
| `worksite-inputs` | El sistema SHALL permitir al administrador de obra restablecer la obra sintética a su versión 1 inicial para ensayos y demostraciones y MUST NOT permitir esa acción a roles sin autorización. | Plan 1.3 (`coordinate-material-shortage`) |
| `work-readiness` | El sistema SHALL calcular la cobertura de material de cada asignación de trabajo al inicio de su bloque horario e indicar cuadrilla, frente, bloque y cantidad faltante. | HU-6, HU-7 |
| `work-readiness` | El sistema SHALL clasificar cada partida dentro de la ventana de anticipación como cubierta, en riesgo, con faltante o por verificar, y mostrar su avance, el motivo y la evidencia. SHALL mostrar el detalle y el estado preventivo por material. | HU-2 |
| `work-readiness` | El sistema SHALL abrir una restricción cuando la cantidad cubicada de una partida suministrada por la constructora no tenga OC. | HU-3 |
| `work-readiness` | El sistema MUST NOT exigir una OC cuando suministra el subcontratista, y SHALL abrir una restricción si falta el aviso de recepción a bodega dentro del plazo configurado. | HU-4 |
| `supply-confirmation` | El agente SHALL dirigir cada restricción al responsable definido para su tipo y avisar una sola vez por partida, material y revisión. | HU-3, HU-4 |
| `supply-confirmation` | El agente SHALL comunicar al jefe de bodega cada aviso de recepción interpretado, con material, cantidad, fecha y hora, sin aumentar el stock. | HU-4 |
| `progress-tracking` | El sistema SHALL permitir al jefe de terreno registrar por asignación la cantidad ejecutada y las horas hombre de la jornada, y SHALL recalcular el avance y la desviación de la partida. | HU-11 |
| `progress-tracking` | El agente SHALL recordar al jefe de terreno un parte diario no cargado a la hora límite y MUST NOT tratar el avance faltante como cero. | HU-12 |
| `decision-center` | El sistema SHALL permitir al dueño pausar al agente y MUST NOT enviar, proponer ni aplicar acciones mientras dure la pausa. | HU-9 |
| `decision-center` | El sistema SHALL mostrar el registro agrupado por partida. | HU-10 |
| `decision-center` | El agente SHALL operar mediante seis herramientas acotadas (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta` con compuerta humana de servidor y `notificar_usuarios`), con límite de iteraciones, traza auditable y detención segura ante pausa o fallo del modelo. | Plan 2.6 (`coordinate-material-shortage`) |
| `daily-preventive-analysis` | El sistema SHALL programar una corrida global diaria a las 07:00 `America/Santiago`, activar con un `POST` autenticado el análisis de todos los registros `Work` y devolver un resultado distinguible por obra, sin omitir pausa ni compuertas humanas. | HU-14; [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md) |

## 15. Historias de usuario

Las historias HU-5 a HU-8 ya tienen escenarios en el cambio vigente; aquí van adaptadas al cálculo por bloque.

**HU-1 · Cargar la obra** (F1)
- **Dado** que Ana tiene los datos de la obra de ejemplo
- **Cuando** los carga y una fila apunta a otra obra
- **Entonces** el agente muestra la fila y el motivo, y conserva la versión anterior.

**HU-2 · Ver el estado de las partidas** (F2)
- **Dado** que hay una versión de obra vigente
- **Cuando** Ana pide «revisar ahora»
- **Entonces** ve cada partida dentro de la ventana con su avance, su color, su motivo y la evidencia usada.

**HU-3 · Avisar una OC faltante** (F2, F3)
- **Dado** que P-CER empieza dentro de la ventana, la suministra la constructora y no tiene OC
- **Cuando** el agente revisa dos veces seguidas
- **Entonces** Paula recibe un solo aviso con partida, material, cantidad y fecha límite.

**HU-4 · Pedir el aviso de recepción al subcontratista** (F2, F3)
- **Dado** que P-PIN la suministra Diego, empieza el miércoles 16 y no hay aviso de recepción a bodega
- **Cuando** el agente revisa y Diego responde «llegan 40 tinetas el martes 15 a las 10»
- **Entonces** el agente no reclama una OC, guarda el aviso con el texto original, se lo comunica a Marta y el stock no cambia.

**HU-5 · Preguntar al proveedor** (F3)
- **Dado** que P-TAB tiene una OC de 120 sin despacho confirmado
- **Cuando** el agente revisa
- **Entonces** Rosa recibe una sola consulta con línea, material, cantidad y fecha requerida.

**HU-6 · Entender una respuesta parcial y calcular por bloque** (F3, F2)
- **Dado** que Rosa escribe que entrega 70 el 16 y 50 el 21
- **Cuando** el agente interpreta el mensaje
- **Entonces** quedan dos tramos con el texto original, el stock no cambia, A1 y A2 quedan cubiertas, B1 tiene 5 de 30 y B2 tiene 0 de 25.

**HU-7 · Usar la hora de una entrega** (F2)
- **Dado** que Rosa escribe que las 50 llegan el viernes 18 a las 13:00
- **Cuando** el motor recalcula
- **Entonces** B1 sigue sin material (5 de 30) y B2 queda cubierta.

**HU-8 · Pedir aclaración** (F3)
- **Dado** que Rosa escribe «quizá el lunes»
- **Cuando** el agente interpreta el mensaje
- **Entonces** pide aclaración y no modifica lo confirmado.

**HU-9 · Detener al agente** (T1)
- **Dado** que Ana pausó al agente
- **Cuando** se pide «revisar ahora» o llega un mensaje
- **Entonces** no se envía ni se aplica nada y queda registrado que estaba en pausa.

**HU-10 · Reconstruir lo que pasó** (T1)
- **Dado** que P-TAB fue reprogramada
- **Cuando** Ana abre su registro
- **Entonces** ve en orden la respuesta, el cálculo, las propuestas, las dos conformidades y la versión del plan.

**HU-11 · Cargar el parte diario** (F5)
- **Dado** que P-MOL tiene 200 m en total, 100 m ejecutados y 40 m programados hoy
- **Cuando** Carla registra 30 m ejecutados al cierre de la jornada
- **Entonces** el avance de P-MOL pasa a 65 %, la desviación es −10 m y el saldo queda visible sin cambiar el plan.

**HU-12 · Recordar un parte diario faltante** (F5)
- **Dado** que pasó la hora límite y Carla no cargó el parte
- **Cuando** el agente revisa
- **Entonces** le envía un solo recordatorio y el avance de ese día figura como desconocido.

**HU-13 · Corregir y aprobar con doble conformidad** (F4)
- **Dado** que el agente propuso el piso 4 para la cuadrilla de Luis
- **Cuando** Carla informa que el piso 4 está bloqueado y luego aprueba el piso 6
- **Entonces** la primera propuesta se invalida, Luis recibe la solicitud y las asignaciones cambian solo cuando él confirma.

**HU-14 · Iniciar análisis preventivo diario** (F2/T1; propuesta pendiente)
- **Dado** que llega el tick global de las 07:00 `America/Santiago` y existen registros `Work`
- **Cuando** el scheduler envía un `POST` autenticado por lote
- **Entonces** la API procesa cada obra y devuelve un resultado por `workId`; una pausa bloquea acciones y el agente no confirma propuestas ni cambia el plan sin las conformidades humanas requeridas.

## 16. Slices funcionales del producto

Cada slice es de un solo dueño y cruza datos, reglas, agente y pantalla [D4]. Se da por terminado cuando quien lo recibe lo prueba con el caso común.

| Slice | Dueño | Datos | Reglas | Agente | Pantalla | Terminado cuando |
|---|---|---|---|---|---|---|
| **S0** Modelo y datos | Nico | Esquema según el [diagrama](diagrama-division-trabajo.mermaid); datos del caso | Validación de entradas y versión | — | Resumen de carga | HU-1 pasa |
| **S1** Tablero | Seba | Casos esperados por bloque | Cobertura por bloque; estado por partida | — | Tablero con avance, estado y motivo | HU-2 y HU-7 pasan |
| **S2** OC preventiva | Nico | P-CER | Regla de OC faltante | Redacta el aviso | Chat de abastecimiento | HU-3 pasa |
| **S3** Consulta | Oscar | Línea de OC | Recibe tramos y recalcula | Consulta, interpretación, aclaración | Chat del proveedor y tramos | HU-5, HU-6 y HU-8 pasan con texto nuevo |
| **S4** Doble conformidad | Mike | Frentes, liberaciones, cuadrillas | Elegibilidad, permisos, versión | — | Propuesta, corrección, botones por rol | HU-13 pasa |
| **S5** Registro y pausa | Seba | — | Registro y bandera de pausa | Respeta la pausa | Registro por partida y botón | HU-9 y HU-10 pasan |
| **S6** Aviso de recepción | Oscar | P-PIN | Regla del aviso y plazo | Pide el aviso, lo interpreta, avisa a bodega | Chat del subcontratista y de bodega | HU-4 pasa |
| **S7** Parte diario | Nico | P-MOL | Avance, desviación, saldo | Recordatorio | Formulario del parte y avance en el tablero | HU-11 y HU-12 pasan |
| **S8** Guía contra OC (P1) | Por asignar | Guía con diferencia | Comparación | Redacta el aviso | Aviso en dos chats | Diferencia detectada y recalculada |

**Orden de construcción.** S0 y base de interfaz → S1 y S2 (primera integración) → S3 → S4 (punta a punta) → S5, S6 y S7.

## 17. Actualización de la propuesta de arquitectura

La fuente es [arquitectura/reagenda.json](arquitectura/diagrama/reagenda.json) y su vista es [arquitectura/reagenda.md](arquitectura/diagrama/reagenda.md). El diagrama no se repite aquí.

| Cambio aplicado | Motivo |
|---|---|
| Telegram se reemplaza por un **chat propio**, dentro de nuestro código, con una conversación por rol | D5 |
| **SQLite con Prisma** se mantiene; el esquema queda listo para migrar a Postgres, fuera de la demo | D6 |
| Nuevo actor **Administrador de obra**: configura y pausa | D1 |
| Nuevo actor **Abastecimiento**: recibe el aviso de OC faltante | D3 |
| «Capataz y bodega» se separa en **Subcontratista** (confirma su cuadrilla, avisa recepciones) y **Jefe de bodega** (recibe el aviso) | D8 |
| El **jefe de terreno** carga el parte diario | D2 |
| El motor calcula **cobertura por bloque, avance y frentes** | D2 |
| La bandeja pasa a **tablero de partidas y bandejas por rol** | D2, D5 |
| El scheduler/worker BullMQ inicia el análisis global diario a las 07:00 `America/Santiago` con un `POST` autenticado por lote; Redis conserva cola y recurrencia, sin tabla de ejecución nueva en Prisma | [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md); manual «Revisar ahora» independiente |
| La API devuelve resultados por `workId`; el principal técnico no se convierte en cargo humano ni supera las compuertas | [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md) |

| `orq` e `interp` evolucionan a un **bucle agéntico acotado con seis herramientas explícitas** (`contactar_proveedores`, `interpretar_respuesta_proveedor`, `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta` y `notificar_usuarios`) sobre el AI SDK de Vercel (`ai` + `@ai-sdk/anthropic`) con traza en S5 [R] | Propuesta del caso cero (`coordinate-material-shortage`, plan `2.6`) |

**No cambia:** la separación entre la capa agéntica (razonamiento, texto y selección entre herramientas acotadas) y el motor determinista (cuentas, validaciones y permisos), la compuerta humana obligatoria antes de versionar el plan (`RN13`, `RN14`), ni la pausa (`RN18`).

**Diagrama.** La fuente es [reagenda.json](arquitectura/diagrama/reagenda.json) y el generador local es [`sincronizar.mjs`](arquitectura/diagrama/sincronizar.mjs). `reagenda.md` se regeneró; `node docs/arquitectura/diagrama/sincronizar.mjs --check` sigue fallando porque el HTML existente conserva el arco antiguo y no contiene los nodos ni flechas nuevos. Archify no está en el repositorio; el HTML queda intacto hasta contar con autorización para ejecutarlo.

---

## Modelo de dominio

Fuente: [diagrama de división del trabajo](diagrama-division-trabajo.mermaid). Definiciones y ejemplo numérico: [asignaciones de trabajo](ASIGNACIONES-DE-TRABAJO.md). Tres cadenas parten de la partida.

**Ejecución: qué se hace, dónde, quién y cuándo**

| Entidad | Qué es | Fuente en una empresa |
|---|---|---|
| Obra | El proyecto | ERP |
| Etapa | Grupo de partidas de una fase: obra gruesa, terminaciones | Presupuesto |
| **Partida** | Trabajo constructivo. Tiene cantidad total, unidad y avance físico | Presupuesto y EETT |
| Frente | Lugar físico donde se ejecuta | Plan |
| Actividad | Una partida programada en un frente | Plan semanal |
| Cuadrilla | Equipo con una especialidad, de la constructora o de un subcontratista | Subcontratos |
| Jornada | Día de trabajo, dividido en bloques horarios | Calendario de obra |
| **Asignación de trabajo** | Cantidad que una cuadrilla ejecuta en un frente durante un bloque. Unidad de cálculo | Plan semanal |
| Parte diario | Lo ejecutado en una jornada. Lo carga el jefe de terreno | Jefe de terreno |
| Registro de avance | Una línea del parte: cantidad ejecutada y horas hombre de una asignación | Jefe de terreno |

**Materiales: qué se necesita, quién lo trae y qué hay**

| Entidad | Qué es | Fuente en una empresa |
|---|---|---|
| Material | Lo que se consume | Catálogo |
| Requerimiento | Material de una partida, consumo por unidad de trabajo y quién suministra | Cubicación y contrato |
| Orden de compra y línea | Compra de la constructora, con su estado | ERP |
| Asignación de OC | Parte de una línea destinada a un requerimiento. No confundir con la asignación de trabajo | ERP |
| Compromiso | Entrega prometida por el proveedor: cantidad, fecha y hora | Respuesta del proveedor |
| Aviso de recepción | Entrega anunciada por el subcontratista para su propia compra | Respuesta del subcontratista |
| Recepción | Ingreso por guía con un único origen en P0, línea de OC propia o aviso del subcontratista según quién suministra | Jefe de bodega |
| Stock y reserva | Existencia en bodega y cantidad apartada para una asignación | Bodega |

**Decisiones: qué impide ejecutar y cómo se resuelve**

| Entidad | Qué es | Quién la crea |
|---|---|---|
| Restricción | Lo que impide ejecutar una partida, con tipo, responsable y estado | Agente |
| Propuesta | Alternativa para una cuadrilla | Agente |
| Decisión | Corrección, aprobación, rechazo o conformidad, con actor y hora | Personas |

## Consolidación del producto

**Las cinco preguntas de la organización**

| Pregunta | Respuesta | Dónde se ve |
|---|---|---|
| ¿Quién es responsable del agente? | El administrador de obra. El jefe de terreno decide los cambios de cuadrilla y carga el parte diario. | Pasos 1, 12 y 14 de la demo |
| ¿Cuándo actúa y con qué información? | El tick global diario inicia la revisión a las 07:00 `America/Santiago`. «Revisar ahora» también permite iniciarla manualmente. El análisis usa plan por bloque, cubicación, OC, recepciones, stock, respuestas y partes diarios. | Pasos 2 y 7; [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md) |
| ¿Qué ejecuta solo? | Valida, calcula, avisa, pregunta, interpreta, recuerda y propone. Ver sección 7. | Pasos 3 a 7 |
| ¿Cómo se corrige o detiene? | Corrección que invalida la propuesta, rechazo, declinación del subcontratista y pausa. | Pasos 9, 10 y 14 |
| ¿Qué necesita en una empresa real? | Lectura del ERP (OC y recepciones), plan semanal por cuadrilla y bloque, cubicación por partida, parte diario, responsables con contacto y consentimiento, y una obra autorizada para medir. | Pitch |

**Indicadores de éxito** (a medir en un piloto; hoy no hay cifras reales)

| Indicador | Cómo se mide |
|---|---|
| Anticipación | Días entre la detección y el bloque afectado |
| Bloques de cuadrilla sin material | Bloques programados que empezaron sin material |
| Restricciones cerradas a tiempo | Cerradas antes del bloque sobre abiertas |
| Tiempo de respuesta | Horas entre consulta y respuesta útil |
| Propuestas útiles | Aceptadas o corregidas sobre propuestas |
| Partes diarios al día | Jornadas con parte cargado antes de la hora límite |
| Recepciones avisadas | Entregas de subcontratistas con aviso previo a bodega sobre el total |

**Supuestos sin validar en terreno**

| Supuesto | Riesgo si es falso |
|---|---|
| El plan semanal existe por cuadrilla y bloque horario | El cálculo por bloque no tiene datos; habría que calcular por día |
| La constructora tiene la cubicación en un formato legible | No hay con qué cruzar |
| El stock de bodega está al día | El agente da verde con datos viejos |
| El proveedor y el subcontratista contestan por un canal escrito | No hay respuesta que interpretar |
| El jefe de terreno carga el parte diario cada día | El avance queda desconocido |
| El jefe de terreno puede reasignar frentes dentro de la semana | F4 no aplica |
| Las obligaciones de la Ley REP por actor | F7 no se puede automatizar |
| Si la oficina técnica revisará los datos extraídos de documentos | Revisión de documentos sin dueño |

---

## Registro de cambios

| Fecha | Cambio |
|---|---|
| 2026-12-20 | Se actualiza el calendario sintético del caso cero de `coordinate-material-shortage`. El seed y los ejemplos arrancan el 20 de diciembre y mantienen el cálculo de cobertura y la doble conformidad (§10.1). |
| 2026-12-20 | Se archiva [`run-daily-analysis-on-demand`](../openspec/changes/archive/2026-12-20-run-daily-analysis-on-demand/tasks.md) con las cinco tareas completas y la evidencia de SQLite y Playwright. El disparador de Administración queda registrado en [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md) (§14). |
| 2026-12-20 | Se sincroniza `run-daily-analysis-on-demand` en [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md). La especificación vigente registra el disparador global de Administración, el permiso explícito y la respuesta del panel. El cambio sigue abierto (§6, §7 y §14). |
| 2026-12-20 | Se implementa `run-daily-analysis-on-demand` con permiso de cuenta y origen, lote compartido y resumen global en Administración. Se verifican la API y los efectos en SQLite sintético. Playwright verifica el panel en celular y escritorio (§14). |
| 2026-12-20 | Se archiva `monitor-partida-readiness` con sus tres capacidades ya sincronizadas en `openspec/specs/`. Por instrucción del usuario se omiten la revisión visual en navegador y la revisión humana de cierre. No cambia el comportamiento respecto de la sincronización previa (§14). |
| 2026-12-20 | Se propone `run-daily-analysis-on-demand` para ejecutar el lote global desde Administración con un permiso explícito y mostrar su resumen (§14). |
| 2026-12-20 | Se archiva `schedule-daily-preventive-analysis` con las 16 tareas completas y la especificación vigente sincronizada. El ensayo completo con aprobación de terreno y conformidad del subcontratista sigue pendiente en `coordinate-material-shortage` (§14). |
| 2026-12-20 | Se sincroniza [`daily-preventive-analysis`](../openspec/specs/daily-preventive-analysis/spec.md) para registrar el tick diario, el POST autenticado, los resultados por obra, la pausa, las compuertas humanas y la deduplicación (§7, §9, §10.1, §14 y §17). El cambio sigue abierto y el ensayo completo de coordinación conserva sus pendientes. |
| 2026-12-20 | `schedule-daily-preventive-analysis` se implementa y verifica en Compose con cuatro obras, modelo simulado, pausa, falla aislada y repetición sin duplicados. Los planes permanecen en v1. Queda pendiente la revisión humana y el ensayo completo con aprobaciones (§9, §10.1, §14). |
| 2026-12-20 | Se propone `schedule-daily-preventive-analysis`: tick global BullMQ diario a las 07:00 `America/Santiago`, un `POST` autenticado por lote y resultados por cada `Work` persistido. «Revisar ahora» sigue independiente; pausa, deduplicación y aprobaciones humanas se conservan. El contrato se relacionará con `schema.prisma`, `v1.1.schemas.ts` y `v1.1.ts`, sin modelo nuevo para el job. Es una propuesta pendiente, no comportamiento vigente (§6, §7, §9, §10.1, §14, §17). |
| 2026-12-20 | Se sincroniza `monitor-partida-readiness` en `work-readiness` y `supply-confirmation`, y se amplía `demo-role-access` conservando sus requisitos anteriores. El cambio sigue abierto. Por instrucción del usuario se omite en esta sincronización la revisión visual en navegador (§14). |
| 2026-12-20 | `monitor-partida-readiness` propone ampliar `demo-role-access` para que Paula, Marta, Luis y Diego usen el chat; habilita cuentas por actor, incluyendo dos subcontratistas con el mismo rol. Rosa sigue simulada sin sesión (§4 y §14). |
| 2026-12-19 | Vichi y el equipo confirman para la tarea 1.1 de `monitor-partida-readiness` el escenario de demanda simultánea: 25 m² por cuadrilla, 30 m² disponibles y déficit conjunto de 20 m². S1 muestra ambas demandas y deja el reparto a terreno; S4 espera la decisión (§10.1 y §14). |
| 2026-12-19 | `monitor-partida-readiness` agrega `concurrentDemands[]` al contrato propuesto S1 → S4 y carga cuatro partidas sintéticas. La cobertura, pausa, aviso P-TAB y avisos de compra/recepción se prueban en SQLite y chat. El tablero consume el avance S7; la prueba HU-11 registra partes previos y del día, deduplica el reenvío y verifica 65 %, −10 m, saldos 10/70 y plan/stock intactos. Persistencia Prisma y API S7 se validan con pruebas unitarias. Los recordatorios automáticos de cierre siguen en `record-daily-progress`; verificación visual de navegador omitida por alcance acordado (§10.1 y §14). |
| 2026-12-19 | Se archiva `add-demo-role-login` tras verificar sus cinco tareas y sincronizar `demo-role-access` (§4 y §14). |
| 2026-12-19 | Se sincroniza `add-demo-role-login` en `openspec/specs/demo-role-access/` con cuentas sintéticas, sesión, formulario y permisos de las API existentes (§4 y §14). El cambio sigue abierto. |
| 2026-12-19 | `add-demo-role-login` limita la autorización de 2.1 a las API existentes de lectura, carga y reinicio. La pausa y aprobación quedan en `coordinate-material-shortage` (§4 y §14). |
| 2026-12-19 | Primera versión consolidada a partir de las mentorías del 18 y 19 de diciembre, el cambio `coordinate-material-shortage` y la arquitectura vigente. |
| 2026-12-19 | Se actualizan las responsabilidades de nueve usuarios, se precisan los avisos de recepción y se incorporan seis perfiles de usuario en la sección 4. |
| 2026-12-19 | Se ratifican D1–D8. Track 2. Desarrollo por slices con dueño y champions. Chat propio en lugar de Telegram. SQLite con Prisma. Cálculo por asignación de trabajo de bloque horario. Entran al P0 el parte diario (F5, S7) y el aviso de recepción del subcontratista (S6). Modelo de dominio alineado con el diagrama y con las asignaciones de trabajo. |
| 2026-12-19 | Se especifican S0–S7 en tres cambios OpenSpec y se precisa el origen exclusivo de las recepciones en P0. |
| 2026-12-19 | Se registra la duración de la presentación: 5 minutos, sin contar las preguntas del jurado. Sin cambio de alcance ni de OpenSpec. |
| 2026-12-19 | Se agrega §10.1, el caso cero para el pitch, contado por cargos y con la respuesta del proveedor escrita en vivo por el equipo, no por el jurado. Incluye cubicación, OC contra entrega y guía, cuadrillas con competencias y bloques de trabajo: solo P-TAB, con trabajo alternativo sin planchas (estructura metálica del piso 6) [R]. El chat combinado queda como maqueta fuera del P0. Sin cambio de OpenSpec. |
| 2026-12-19 | Se agrega el [plan del MVP del caso cero](PLAN-MVP-CASO-CERO.md): 4 horas, cinco personas en paralelo, pasos 1 a 7 y 9 de §10.1 funcionando; el resto del P0 queda en su tabla de trabajo posterior [R]. La demostración pasa a ser en vivo y en producción, sin video de respaldo (§9 y §10). El plan señala tres brechas del caso cero sin requisito: el dato del piso 4, el aviso a bodega por despacho incompleto y el trabajo corrido al martes 22. Sin cambio de OpenSpec. |
| 2026-12-19 | Se propone `ingest-worksite-documents` (P2, S10; §6 y §14). Oficina técnica revisa clasificación, datos y vínculos documentales con evidencia. S0 recibe solo borradores revisados y conserva la confirmación de la versión de obra. |
| 2026-12-19 | Se actualiza `monitor-partida-readiness` según el caso cero (§10.1 y §14). La primera entrega prueba por API la cobertura de P-TAB y el aviso de OC-1043 a terreno con deduplicación y pausa. El tablero completo queda en el P0 posterior a H4. |
| 2026-12-19 | Se actualiza `coordinate-material-shortage` para alinear los primeros puntos de S0 con el [plan del MVP del caso cero](PLAN-MVP-CASO-CERO.md) (Plan 1.1–1.3): se agrega el requisito de reinicio controlado de la obra sintética a versión 1 restringido al administrador (`worksite-inputs`), se proponen `requirementId` y `specialty` en el contrato v1.1 para separar planchas y perfiles en `P-TAB` (pendiente de acuerdo con S1/S3/S4), se explicita la equivalencia `TB1`–`TB4`/`A1`–`B2`, se deja registrada la brecha `B1` [R] y se detalla la entrega incremental en `1.1`–`1.3` (sin modificar `2.2` ni `openspec/specs/`). |
| 2026-12-19 | Se proponen `add-demo-role-login` y `add-case-zero-backoffice` (§4 y §14) para persistir cuentas de demo y mostrar el caso P-TAB con permisos por rol. El ensayo de proveedor y subcontratista requiere acordar simulaciones. |
| 2026-12-19 | Se actualiza `coordinate-material-shortage` según el plan del caso cero (§10.1 y §14). La tarea 2.1 de S3 se divide en dos etapas: en las primeras cuatro horas, la consulta a Rosa y la validación de compromisos se prueban por API con salidas grabadas y prueba ciega; el desfase, el responsable incierto y la vista en pantalla quedan para después de H4. Se agrega el escenario «Dato ausente del mensaje». Los huecos del contrato Compromiso se acuerdan en 1.2. |
| 2026-12-19 | En `coordinate-material-shortage`, S3 alinea su salida con `DeliveryCommitment` del contrato v1.1 de S0 (motivo en `clarificationReason`; instrucciones ignoradas al registro de S5) y propone `claude-sonnet-5-5` para la extracción, configurable por entorno [R]. Un fallo del modelo no se trata como respuesta ambigua del proveedor. Sin cambio de alcance. |
| 2026-12-19 | `coordinate-material-shortage` implementa la búsqueda de frentes de P-TAB (plan 3.1, §10.1). Para frentes viables con el mismo requerimiento, prioriza el de menor consumo cuando el mínimo es único. La integración con S1 y las conformidades siguen pendientes. |
| 2026-12-19 | `add-demo-role-login` propone identificar cada cuenta por un correo electrónico sintético único y usar correo electrónico y contraseña para iniciar sesión en el panel (§4 y §14). |
| 2026-12-19 | `add-demo-role-login` y `add-case-zero-backoffice` proponen una primera pantalla de ingreso y un selector que exige elegir la obra autorizada antes de abrir el panel del rol (§4 y §14). |
| 2026-12-19 | Se ordenan `add-demo-role-login` y `add-case-zero-backoffice` como incrementos independientes: el primero entrega sesión y protección de servidor; el segundo integra selector y panel por rol (§4 y §14). |
| 2026-12-19 | Se actualiza el acuerdo del contrato de `coordinate-material-shortage` y `monitor-partida-readiness`: Prisma es la referencia de persistencia y los esquemas de intercambio definen su validación; `requirementId` y `specialty` se adoptan para S0 y S1. Se documentan las diferencias de representación y la comprobación pendiente de pertenencia a la partida (§14). Sin cambio de alcance funcional. |
| 2026-12-19 | `coordinate-material-shortage` conecta S3 al chat por API: «Revisar ahora» consulta a Rosa, interpreta su respuesta, calcula la cuenta con S1 y guarda la propuesta de S4. La conversación se reconstruye desde SQLite. Simulación explícita [R]: el proveedor no tiene sesión, así que la respuesta del guion de Rosa pasa por el intérprete real; el campo para otras respuestas se propone aparte. Decisiones, mensajes libres y bandeja siguen con datos de prueba. |
| 2026-12-19 | `coordinate-material-shortage` incorpora al plan del caso cero (plan `2.6`, tarea OpenSpec `2.4`) la propuesta [R] de agente con bucle acotado sobre `@anthropic-ai/sdk` y seis herramientas explícitas: `contactar_proveedores`, `interpretar_respuesta_proveedor` (validada deterministamente), `evaluar_cuadrillas`, `redistribuir_carga` (incluyendo la corrección de terreno del paso 5), `confirmar_propuesta` (compuerta humana obligatoria verificada por servidor) y `notificar_usuarios`, con traza en `AuditEventRecord` (§7, §10.1, §12, §14 y §17). Pendiente de implementación; las compuertas `RN4`, `RN9`–`RN16` y `RN18` se mantienen en código. Además se retira a Vichi de las fases de desarrollo y pruebas técnicas del [plan del caso cero](PLAN-MVP-CASO-CERO.md) y de `coordinate-material-shortage/tasks.md` para evitar bloqueos, manteniendo su foco en producto y pitch. |
| 2026-12-19 | `coordinate-material-shortage` y `monitor-partida-readiness` integran el aviso preventivo con el chat: «Revisar ahora» ejecuta la revisión de S1, el chat muestra el aviso de despacho sin confirmar de `InternalNotice` a su destinatario y la consulta de S3 deja de repetirlo (acordado con Seba). Pendientes de S1: registrar el bloqueo en pausa y unificar el actor `agente` en auditoría. |
| 2026-12-19 | `coordinate-material-shortage` muestra en el chat las decisiones de terreno guardadas por S4: motivo de quien decide, propuesta de reemplazo tras corregir, pedido de conformidad tras aprobar, rechazo y plan actualizado. El chat reconstruido distingue respuesta, cuenta, propuestas y autorizaciones (escenario «Reconstrucción»). La conformidad de la cuadrilla sigue sin forma de ingreso porque Luis no tiene sesión. |
| 2026-12-19 | `packages/agent` cambia `@anthropic-ai/sdk` por el AI SDK de Vercel (`ai` 7 + `@ai-sdk/anthropic` 4), a pedido del equipo. El intérprete usa `generateText` con `Output.object` y conserva el mismo comportamiento: Claude Sonnet 5.5, esfuerzo bajo, salida estructurada validada con Zod, respaldo automático ante rechazos (`fallbacks`) y los mismos errores de contingencia. El bucle acotado propuesto en plan `2.6`, tarea `2.4` y `add-bounded-agent-tools` usa el mismo SDK (`tool()` y `generateText` con `stopWhen: isStepCount(6)`); esa propuesta se alineó sin cambiar su alcance. Sin cambio de comportamiento ni de contratos. |
| 2026-12-19 | `add-case-zero-backoffice` implementa sus tareas 1.1, 2.1 y 2.2 sobre SQLite (§4, §10.1 y §14). El acceso lleva al selector y desde la obra cada cargo abre su vista. Terreno ve la bandeja real y aprueba, corrige o rechaza la propuesta con motivo, guardado con `persistProposalReview` de S4; la aprobación queda a la espera del subcontratista y el plan sigue en versión 1. Administración ve el historial y pausa, reanuda o reinicia con su nombre registrado. El contrato v1.1 acepta la categoría `aviso` en el historial. Siguen pendientes la confirmación del subcontratista, los mensajes libres y el ensayo de la tarea 3.1. |
| 2026-12-19 | `add-bounded-agent-tools` migra e implementa sus tareas `1.1`–`3.2` sobre el AI SDK de Vercel (`tool()`, `generateText` con `isStepCount(8)` y `disableParallelToolUse: true`), conecta `POST /api/reviews` y `POST /api/conversation/messages`, agrega estado de carga en `/chat` (`AgentWorkingMessage`) y especifica la tarea `3.3` para presentar las ejecuciones de herramientas como tarjeta estructurada (`kind: "tool_run"` + `<ToolRunCard />`). |
| 2026-12-19 | Se archiva `add-case-zero-backoffice` tras verificar sus cuatro tareas y sincronizar `case-zero-backoffice` en `openspec/specs/` (§4 y §14). El ensayo de la tarea 3.1 recorrió ambos cargos solo con teclado, con foco visible, pantalla pequeña, temas claro y oscuro y bloqueo por rol. La confirmación del subcontratista sigue en `coordinate-material-shortage` y los mensajes libres en `add-bounded-agent-tools`. |
| 2026-12-19 | `add-bounded-agent-tools` cierra y verifica visualmente su tarea `3.3` tras revisión del equipo: el chat de terreno (`/chat`) muestra solo lenguaje natural de obra sin códigos internos ni resumen redundante al final de «Revisar ahora» (avisando únicamente si una compuerta bloqueó una acción), la auditoría de administración (`/admin`, `HistoryTimeline` + `audit-view.ts`) destaca cada evento `tool:*` con etiqueta legible e insignia diferenciada ante bloqueos sin tabla nueva, y el ejecutor optimiza llamadas agrupando etapas seguras en «Revisar ahora» con corte temprano `hasToolCall("redistribuir_carga")` (~7,7 s en vivo frente a ~10 s previos), regla de mínima herramienta en chat libre y `maxDuration = 30` en las rutas de API. |
| 2026-12-20 | `add-bounded-agent-tools` ajusta el escenario de auditoría de la tarea `3.3` (§4 y §14): el historial de administración muestra cada acción del agente una sola vez, junto al hecho que produjo, con una etiqueta legible ("Agente · Consultar al proveedor") y sin nombres técnicos de herramientas, identificadores internos, motivos en formato de código ni referencias a reglas. Los resúmenes de carga, aviso, consulta, compromiso, propuesta y decisión pasan a lenguaje de obra con nombres de bloque y piso. Sin cambio de reglas ni de contratos. |
| 2026-12-20 | Se propone `add-live-multiuser-chat` (sin implementar), sobre el acceso que dejó `monitor-partida-readiness`: tarjeta de conformidad en el chat interno para que Luis confirme o decline y se cree el plan v2 por la ruta de decisiones (destinatario = dueño de la cuadrilla); Rosa recibe la consulta y responde por WhatsApp mediante Kapso (envío por API, *webhook* firmado y deduplicado), sin sesión en la aplicación, con su respuesta interpretada por un procedimiento fijo; guion de Rosa solo con `LEADWAY_RESPUESTAS_GUIONADAS` como plan B; respuesta progresiva con `@ai-sdk/react` como P1 sujeta a autorización. No modifica `demo-role-access`. Requiere autorización para usar Kapso (datos sintéticos y el número de quien representa a Rosa salen a Kapso y Meta) y para exponer el *webhook* con túnel o despliegue. El alcance vigente no cambia hasta aplicar y verificar el cambio. |
| 2026-12-20 | `add-bounded-agent-tools` completa su tarea `4.1` (8/8 tareas) con ensayo controlado en SQLite y ensayo en vivo contra `claude-sonnet-5-5` (`ensayo:tools:controlado` y `ensayo:tools:vivo`, 8/8 escenarios en verde: 70/50 inédito en ~6,0 s y 3 iteraciones, variación 80/40, bloqueo «quizá el lunes» + instrucción ajena, corrección piso 4 → piso 6 en 1 herramienta, bloqueo unilateral en `confirmar_propuesta`, doble conformidad verificada → Plan v2 con 200 perfiles reservados e idempotencia, pausa `409` sin gasto de tokens y reconstrucción 6/6 herramientas tras reinicio). Evidencia en `openspec/changes/archive/2026-12-20-add-bounded-agent-tools/evidencia-ensayo-4.1.md`. |
| 2026-12-20 | Se sincroniza y archiva `add-bounded-agent-tools` en `openspec/specs/agent-tools/spec.md` (`openspec/changes/archive/2026-12-20-add-bounded-agent-tools/`) tras completar las 8 tareas, verificar compatibilidad con los cambios de `monitor-partida-readiness` (S6/S7) y `7635cb9`, y obtener aprobación humana (§7, §10.1 y §14). |
| 2026-12-20 | Se enmienda D5 por decisión del equipo: el proveedor se comunica por WhatsApp mediante Kapso y no tendrá usuario en la aplicación, porque una obra trabaja con muchos proveedores. `add-live-multiuser-chat` se ajusta: cita la enmienda, deja `confirmar_propuesta` sin cambios para respetar la spec vigente `agent-tools` (la conformidad de Luis entra por la ruta de decisiones), corrige enlaces al cambio archivado `add-bounded-agent-tools` y anota el avance de la tarea 1.3 (Sandbox conectado y envío real aceptado). El alcance vigente no cambia hasta aplicar y verificar el cambio. |
| 2026-12-20 | Se propone `add-demo-quick-login` (sin implementar), que modifica `demo-role-access`: con `LEADWAY_DEMO_LOGIN=true` la pantalla de inicio muestra una tarjeta por cada cuenta con acceso web y elegirla completa el inicio de sesión real con sus credenciales sintéticas; apagada por defecto y sin exponer cuentas cuando está apagada (§4 y §14). Encenderla en producción requiere autorización de despliegue. |
| 2026-12-20 | `add-demo-quick-login` se implementa en local (§4 y §14): las tarjetas leen las cuentas con acceso web desde SQLite, entran por la misma acción de inicio de sesión y van debajo del formulario, que queda siempre visible, con el cargo como dato principal. Comprobado en local: con la variable apagada la página no muestra tarjetas ni correos; encendida muestra las seis cuentas. Producción sigue sin la variable. |
| 2026-12-20 | Se propone e implementa en local `open-single-worksite`, que modifica `case-zero-backoffice` (§4 y §14): con una sola obra autorizada y disponible, `/obras` abre directo su panel y este no ofrece "Volver a obras"; con dos o más se muestra el selector; sin obra disponible, el estado vacío. La validación de obra en el servidor no cambia. |
| 2026-12-20 | `open-single-worksite` corrige la navegación de administración (§4 y §14): Ana tenía permiso para el chat pero ningún enlace. El panel de la obra le ofrece "Abrir historial y controles" y "Abrir chat", y los encabezados de `/admin` y `/chat` enlazan la otra vista. Los permisos no cambian. |
| 2026-12-20 | `add-demo-quick-login` cierra la verificación de interfaz (tarea 2.3) en celular y escritorio, en claro y oscuro, con un navegador sin sesión. Con eso, `add-demo-quick-login` y `open-single-worksite` tienen todas sus tareas terminadas. El comportamiento descrito no cambia. |
| 2026-12-20 | Con revisión humana, `add-demo-quick-login` se sincroniza en `demo-role-access` y se archiva; `open-single-worksite` se sincroniza en `case-zero-backoffice` (entrada directa con una sola obra, selector con dos o más, y enlaces entre historial y chat para Ana) y se archiva después de agregar su `design.md`, que registra las decisiones ya implementadas. Al sincronizar se corrige el escenario "Elegir una persona": Carla entra a sus obras por el mismo camino del formulario y no pasa por el selector. |
| 2026-12-20 | `coordinate-material-shortage` completa las tareas de S0 (`1.2` y `1.3`: cuatro partidas, ambos orígenes de recepción `lineId`/`noticeId`, rechazo `422` ante origen inválido o unidad incompatible y distinción entre stock `null` y `0` en `worksite-service.ts`) y marca `2.4` cubierta por `openspec/specs/agent-tools/spec.md`; `record-daily-progress` incorpora `reviewDailyProgressDeadline` (`HU-12`) y corrige brechas de contrato S5, avance previsto (`70 %`), consumo previsto restante, mapeo `daily_report_missing` en bandeja y pausa en auditoría (mantiene el cambio abierto para revisión final) (§10 y §14). |
| 2026-12-20 | `add-live-multiuser-chat` implementado salvo verificación en pantalla, túnel y ensayo (tareas 1.1–3.2 y 6.1). Rosa recibe la consulta por WhatsApp (Kapso) y su respuesta entra por un *webhook* firmado con un procedimiento fijo (interpreta, valida, calcula, propone y le confirma). Luis confirma o declina desde una tarjeta de conformidad en `/chat` y su confirmación crea el plan v2; otros cargos reciben 403 y la pausa bloquea con 409. El guion de Rosa pasa a plan B con `LEADWAY_RESPUESTAS_GUIONADAS=true`. Se declaran los datos que salen a terceros (§9). El alcance vigente cambia solo al sincronizar las specs tras el ensayo y la revisión humana. |
| 2026-12-20 | Se propone `improve-leadway-agent-chat` (§7 y §14): consulta de OC propias desde el chat, ampliación de `interpretar_respuesta_proveedor` con entrega textual al solicitante cuando persiste la duda, historial de intentos de contacto por WhatsApp y búsqueda de alternativas tras una negativa de cuadrilla. Terreno revisa el reemplazo o recibe un aviso con el siguiente paso. El alcance fue acordado; las tareas 1.1–3.1 tienen implementación y evidencia en SQLite, sin sincronizar aún el comportamiento vigente. |
| 2026-12-20 | Se amplía `improve-leadway-agent-chat` (§7 y §14): la búsqueda por caso compara combinaciones de cuadrillas, stock, frentes y horarios con el plan vigente. Tras una negativa o evidencia nueva, terreno puede pedir otra opción, añadir datos, decidir una prioridad o suspender propuestas. Se agrega `revisar_partidas` para comprobar sincronización a través de `/api/reviews` en el ciclo diario y al planificar con datos nuevos o desfasados. El chat identifica a la persona a quien se pidió conformidad, al interlocutor que respondió y su motivo; explicita una solicitud sin respuesta como pendiente o vencida. |
| 2026-12-20 | Se precisa `improve-leadway-agent-chat` (§7 y §14): lectura paginada de OC propias (10 por página), filtro por fecha de emisión/partida, `Supplier` relacionado por `supplierId`, y derivación sugerida a abastecimiento sin emisión autónoma. Se añade trazabilidad de solicitudes y respuestas entre roles: identificar interlocutor y respuesta, y distinguirla de la ausencia de respuesta. Sigue propuesto, no vigente. |
| 2026-12-20 | Se implementa localmente parte de 4.4 de `improve-leadway-agent-chat`: evaluación y comparación común para la búsqueda de alternativas, estado persistente por caso, opciones ya presentadas, antecedentes y suspensión/reanudación. Falta verificar los disparadores de negativa y el flujo completo de cuadrilla; el cambio sigue propuesto y no se sincroniza a specs vigentes. |
| 2026-12-20 | Se cierra la aceptación local de `improve-leadway-agent-chat` con pruebas unitarias y de integración. Cada opción conserva su identidad y sus movimientos. La aplicación exige conformidad de cada empresa y revalida el plan. El ensayo sintético registró una negativa, otra propuesta y una reanudación tras consultar la revisión 2 por API, con plan v1 y sin reservas. Las pruebas de navegador quedaron fuera del alcance acordado. El cambio continúa propuesto. [Evidencia](../openspec/changes/archive/2026-12-20-improve-leadway-agent-chat/evidencia-aceptacion.md). |
| 2026-12-20 | Se propone `describe-materials-per-work-item` (§6, §14 y contratos): persiste descripción técnica nullable por requerimiento, proyecta estados preventivos por material y enlaza proveedor/OC o responsable/aviso de subcontratista en la tarjeta. Pasaron pruebas de contrato, persistencia, evaluación y adaptación; Playwright verificó la ruta de obra, la compra con proveedor y el suministro por subcontratista desde SQLite sintético. La medición pasó en cinco tamaños y se revisaron capturas en claro y oscuro. Sigue propuesta y no modifica `openspec/specs/`. |
| 2026-12-20 | Se sincroniza `describe-materials-per-work-item` con [`work-readiness`](../openspec/specs/work-readiness/spec.md) (§6 y §14). Queda vigente el detalle preventivo por material con proveedor o responsable de suministro. El cambio OpenSpec sigue abierto. |
| 2026-12-20 | Se acota `improve-leadway-agent-chat` a sincronización de solo lectura en `revisar_partidas`. El chat y el lote diario consultan `POST /api/reviews` y la búsqueda usa su evaluación vigente. La revisión completa desde el agente queda para un cambio posterior. |
| 2026-12-20 | Se archiva `describe-materials-per-work-item` tras revisión humana y verificación; el detalle preventivo por material permanece vigente en `work-readiness` (§6 y §14). |
| 2026-12-20 | `improve-leadway-agent-chat` agrega búsqueda tras declinar, entrega privada del original pendiente al responsable de una consulta diaria y una lectura local de respaldo para revisar partidas en el chat autenticado. |
| 2026-12-20 | `improve-leadway-agent-chat` permite recontactar por pedido explícito del chat con una clave por mensaje humano y expone en el historial el origen de la consulta y si llegó una respuesta vinculada, conservando la deduplicación automática de RN9. |
| 2026-12-20 | Con revisión humana, pruebas unitarias y de integración, `improve-leadway-agent-chat` se sincroniza en `agent-tools` y se archiva. El original ambiguo entre consultas de un mismo solicitante se muestra solo a esa persona como pendiente; con solicitantes distintos permanece sin entrega. La revisión completa desde `revisar_partidas` queda para un cambio posterior. |
| 2026-12-20 | Se corrige la asociación de respuestas de Kapso: una cita a la aclaración de Leadway se relaciona con el contacto original del proveedor. Si el procesamiento posterior al acuse falla y la recepción sigue pendiente, un reintento firmado puede reanudarla sin duplicar un mensaje ya procesado. |
| 2026-12-20 | Se propone `present-site-manager-briefing` (sin implementar). Agrega la capacidad `site-briefing`: informe de Leadway arriba de la vista de la obra, revisión al entrar solo cuando falta, pasos reales en vivo y decisiones desde el informe. Modifica `daily-preventive-analysis`: cada revisión terminada queda registrada en `AuditEventRecord`, sin cambiar `schema.prisma`. Primero se hará un prototipo para acordar el diseño con Mike y Valentina (§9). |
| 2026-12-20 | `present-site-manager-briefing`, tras tres iteraciones del prototipo con Oscar: «Leadway» pasa a pantalla completa y las partidas a un apartado propio con marca de cambios. Se agregan herramientas visibles, la etiqueta de estado del agente y proveedores nombrados en genérico. Sin cambios en `schema.prisma`; la marca de cambios vive en el navegador (§9). |
| 2026-12-20 | `present-site-manager-briefing`, implementación local sin publicar (tareas 2.1, 2.2 y 3.1 cerradas; 3.2, 4.1 y 4.2 con avance). La revisión registra `revision_terminada` o `revision_fallida` en `AuditEventRecord`, avisa sus pasos reales y alimenta `GET /api/briefing` y `POST /api/briefing/review`. `/obras/[workId]` muestra los apartados Leadway y Partidas. No cambia el comportamiento vigente de `openspec/specs/` ni `schema.prisma`. «Revisar Partidas» de la vista de la obra se reemplaza por «Revisar de nuevo» del informe, y el encabezado se compacta en celular. Falta el acuerdo de diseño (1.2) y los escenarios que usan el modelo real. | Oscar |
| 2026-12-20 | Avisos de S2 y S6 (`sin_oc`, `sin_aviso_recepcion`): una revisión nueva de la obra ya no repite el aviso si la restricción no cambió (mismo tipo, partida, material, cantidad y fecha límite). Antes cada aprobación, confirmación o respuesta del proveedor generaba un aviso duplicado al mismo destinatario. Un cambio de cantidad o fecha sí avisa de nuevo, y el reinicio de la obra los vuelve a generar. Se mantiene la regla de una vez por revisión; no cambia `schema.prisma`. Encontrado en el ensayo de `present-site-manager-briefing`. | Oscar (revisión para Nico y Seba) |
| 2026-12-20 | Intérprete del proveedor (`improve-leadway-agent-chat`): el código del material de la propia consulta ya no tiene que aparecer literal en el mensaje («planchas» basta); un material distinto sigue en aclaración y la OC y la línea siguen exigiendo cita literal. El informe de Leadway dice «Plan actualizado a la versión N» cuando el plan cambió tras la última revisión. Encontrado en el ensayo completo con el modelo real. | Oscar (revisión para Seba) |
| 2026-12-20 | Datos del caso cero: OC-1044 y OC-1051 no tenían la columna `issuedAt` en `ordenes_compra.csv` y la carga se rechazaba («requerimiento inexistente: 840»), lo que hacía fallar el CI de `main` y el arranque con datos. Se dejan sin fecha de emisión (vacío, se lee como `null`); no se inventan fechas. | Oscar (revisión para Seba) |
