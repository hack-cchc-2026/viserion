# 10 · Entrevista y validación de campo — Hack CChC 2026

**Fecha de consolidación:** 18 de diciembre de 2026\
**Origen:** entrevista realizada por un integrante del equipo a un ingeniero en construcción civil que tiene su propia empresa constructora y relata experiencia como constructor, mandante e inspector técnico de obras (ITO), incluidas obras municipales.\
**Estado:** investigación previa y propuesta de alcance; Reagenda (nombre propuesto) es la favorita del equipo según la conversación del 17 de diciembre. La selección y el alcance finales deben ratificarse con el equipo y los mentores.\
**Ubicación sugerida:** `docs/investigacion/10-entrevista-y-validacion-de-campo.md`.\
**Complementa:** [07 · Reagenda](07-validacion-reagenda.md), [08 · Garantía Viva](08-validacion-garantia-viva.md), [09 · Antes de Tapar](09-validacion-antes-de-tapar.md), [04 · Propuestas finalistas](04-propuestas-finalistas.md), [05 · Decisión y plan](05-decision-y-plan.md) y [Fuentes](06-fuentes.md).

> **Importante para agentes y equipo:** no es un producto construido ni una instrucción para implementar las tres ideas. Es evidencia de investigación que actualiza las hipótesis de la ronda anterior. La solución al desafío debe construirse durante el evento y los desarrollos previos utilizados deben declararse según las bases.

## 0. Resumen ejecutivo

La entrevista cubrió tres problemas: retrasos de abastecimiento que afectan la ejecución, cambios contractuales que pueden alterar garantías y trabajos reportados como terminados que aún no están correctamente recepcionados.

**Reagenda es la favorita, pero no está comercialmente validada.** El testimonio sustenta su problema y su mecanismo de recuperación: la carta Gantt depende del abastecimiento, las entregas pueden ser parciales o tardías, y ante restricciones se adelantan otras partidas cuando es viable. También revela la importancia de las alternativas de suministro y la existencia de herramientas de control como la curva S.

La propuesta se debe concentrar en **anticipar un déficit de material, traducirlo a impacto sobre partidas y cuadrillas, proponer una alternativa ejecutable y gestionar su aprobación**. No construir otro ERP, otro dashboard de curva S ni un planificador integral. El agente conecta sistemas y coordina decisiones.

| Idea (nombre propuesto) | Evidencia de entrevista | Oportunidad | Riesgo pendiente |
|---|---|---|---|
| **Reagenda (favorita)** | Alta dentro de esta entrevista: A1–A4 y A6 | Continuidad operacional, abastecimiento y reprogramación de corto plazo | Disponibilidad de datos, automatización previa en empresas y competencia cercana |
| **Antes de Tapar** | Alta dentro de esta entrevista: A7–A8 | Anticipar controles y recepciones para no bloquear ni habilitar indebidamente partidas | Soluciones chilenas ya vinculan calidad y planificación; autoridad de aprobación y datos |
| **Garantía Viva** | Media: A5 y A6 explican alcance y control de obra, no gestión documental completa | Detectar garantías afectadas por cambios contractuales y gestionar correcciones | Frecuencia, tiempo manual, validación frente a Ademis y precisión contractual |

La clasificación es cualitativa, no una encuesta, una puntuación oficial ni una medición de mercado.

## 1. Metodología, procedencia y límites

La fuente primaria son **ocho transcripciones compartidas por el entrevistador entre el 16 y 17 de diciembre de 2026**. Las agrupamos cronológicamente como A1 a A8. No se dispone de los audios originales ni de timestamps verificados. Se conservan fragmentos literales, incluidos chilenismos, repeticiones y lenguaje oral, cuando aportan al análisis. Se resume el resto de la entrevista; no se reproduce una transcripción íntegra ni detalles personales o instrucciones de ensayos técnicos.

**Privacidad:** omitir nombre, empresa, contactos y datos no necesarios del entrevistado. Antes de publicar citas, antecedentes de obras o documentos en un repositorio público, obtener autorización. El caso de material exclusivo se describe sin identificar la obra o proveedor. Los casos públicos de SERVIU/MINVU se mantienen identificados por tratarse de documentación oficial pública.

Clasificación utilizada:

- **E — Evidencia testimonial:** lo relata el entrevistado; no equivale a una comprobación externa.
- **D — Evidencia documental:** una base, manual, documento oficial o fuente pública consultada en la investigación previa.
- **H — Hipótesis:** inferencia a validar con usuarios/mentores. No presentar como resultado probado.
- **P — Propuesta:** decisión de diseño o de alcance del MVP. No implica que esté implementada.
- **S — Sintético:** dato o caso creado exclusivamente para pruebas. Debe quedar rotulado en la demo.

**No confundir validación del problema con validación de la solución**, ni una persona con el mercado chileno completo. No confirmamos presupuesto de compra, disposición de pago, tasa de incidencias, ahorro realizado, uso actual de plataformas específicas ni que una solución sea inédita.

### Índice de la entrevista

| ID | Tema | Relevancia | Fuente primaria |
|---|---|---|---|
| A1 | Planificación, consulta de stock, entregas parciales, atraso de importación, multas y alternativas | Reagenda | Audio 1 |
| A2 | Proveedores pequeños vs. grandes; costo, riesgo y diversificación | Reagenda | Audio 2 |
| A3 | Productos exclusivos y restricciones de compatibilidad | Reagenda | Audio 3 |
| A4 | Rol mandante/ITO, avance, ruta crítica, recuperación y fiscalización | Reagenda; contexto de garantías | Audio 4 |
| A5 | Cambio de alcance, monto o plazo y contratos afectados | Garantía Viva | Audio sobre garantías |
| A6 | Carta Gantt y curva S para control del proyecto modificado | Reagenda; límite de validación de Garantía Viva | Audio de seguimiento de garantías |
| A7 | Inspección, recepción, libro de obra, roles y retrabajo | Antes de Tapar | Audio extenso sobre calidad |
| A8 | Resumen: terminación, revisión, pruebas y recepción formal | Antes de Tapar | Audio final de calidad |

## 2. Entrevista — hallazgos por audio

### A1. Planificación y abastecimiento

**Evidencia textual:**

> Cuando tengo un proyecto grande, hablo con el proveedor y le pido el stock.

> Entonces yo veo si mi partida de instalación de cerámica se va a demorar tres meses, claro, me calza. ¿Cachái?

> al proveedor le puede fallar su, su, el ingreso, entonces eso a mí me atrasa.

El entrevistado explica que un programa de trabajo en Project/carta Gantt tiene tiempos de ejecución, y requiere disponibilidad de materiales en las fechas correspondientes. Revisa el stock con sus proveedores antes de comprometer el abastecimiento.

Describe un **ejemplo ilustrativo de 30.000 m² de cerámica** del mismo modelo: un proveedor podría entregar 10.000 m² ahora, otros 10.000 el próximo mes y los 10.000 restantes el siguiente. Si la instalación dura tres meses y el ritmo de consumo calza con la entrega, ese plan podría ser viable. No es evidencia de una obra con esos montos ni de que ese ritmo sea universal.

Los proveedores también dependen de su cadena de suministro, incluyendo importaciones; relata que le ha ocurrido que un atraso del proveedor retrase su trabajo. Usa compromisos contractuales y eventualmente penalizaciones, o compra material compatible a más de un proveedor.

**Implicancias para Reagenda:**
- Registrar compromisos por **cantidad, unidad y fecha**, no solo una fecha por OC.
- Vincular cada entrega a la fecha de necesidad de una actividad.
- Preguntar anticipadamente y manejar respuestas parciales, inciertas o ausentes.
- Distinguir stock físico recibido, stock reservado y promesas de entrega.

### A2. Diversificación, costo y exposición

> Busco dos o tres proveedores del mismo producto. Son proveedores más chicos y generalmente tienen precios más baratos que los grandes, ¿cachái?

> Y al final, si tú les cobrái boleta y toda la cuestión, claro, ellos te lo van a pagar igual, pero al final tú sois el que te atrasaste.

Según su experiencia, los proveedores grandes suelen aceptar compromisos y penalizaciones porque tienen más capacidad de stock, pero también pueden cobrar más. Un proveedor pequeño podría no aceptar penalizaciones importantes. Su estrategia habitual para productos masivos es comprar a dos o tres proveedores compatibles, de modo que la falta de uno pueda mitigarse con otro.

**Interpretación:** no hay una estrategia de suministro universal. El agente debería conocer si existe un suministro alternativo aprobado, pero **la optimización de compras multiobjetivo y la negociación automática no son necesarias en la primera demo**. La pérdida de plazo no se elimina simplemente por una compensación contractual.

No extrapolar a todo el mercado que los proveedores pequeños siempre son más baratos ni más confiables. No usar cifras de ahorro simuladas como evidencia real.

### A3. Exclusividad y especificaciones técnicas

> Entonces, solamente un proveedor traía eso. Entonces ahí, claro, me casé con un proveedor, ahí tiré contrato, en caso de atraso multas, ¿cachái?

El entrevistado relata un caso de revestimiento especializado con requerimientos acústicos, térmicos y de diseño en una obra hospitalaria. Según él, un solo proveedor traía el producto exigido. La exclusividad restringió alternativas y, por tanto, el control contractual y del cumplimiento cobró relevancia.

**Implicancia:** un material equivalente no se define solo por categoría o precio. Deben comprobarse especificaciones, modelo, aprobación técnica, fecha, unidad y disponibilidad. Cuando no exista alternativa válida, la acción correcta puede ser escalar y replantear la secuencia, no sustituir automáticamente.

### A4. Mandante, programación, ruta crítica y recuperación

> Oye, de acuerdo a la carta Gantt que tú me pasaste, en esta fecha tú ya deberías tener esta partida, esta, esta y esta ejecutada. Resulta que ahora vengo a revisar y está a la mitad recién esa. Eso habla que vamos a tener un atraso. ¿Qué solución me dai?

> No, lo que pasa es que nos atrasamos porque el proveedor no llegó con el material, entonces no pudimos avanzar con esta partida, pero avanzamos con otra. Entonces ganamos tiempo por otro lado

Los dos fragmentos anteriores corresponden a un **diálogo ilustrativo** relatado por el entrevistado para explicar la relación mandante-administrador, no a una incidencia individual con un registro de fechas comprobado.

> Entonces por eso se llama ruta crítica, porque si te atrasái ahí te tira pa' abajo todo el proyecto.

> Pero empiezan a trabajar doble turno, horas extras, ¿cachái?, hasta que los locos se van regularizando y hasta que lleguen.

Relata que como mandante y anteriormente como ITO compara los avances comprometidos con ejecución real. Cuando una partida se atrasa, evalúa sus dependencias y solicita un plan de recuperación. Adelantar trabajo en otros frentes puede permitir mantener ocupada una cuadrilla; sin embargo, una contingencia crítica puede alterar la fecha final.

Menciona acciones de recuperación con turnos adicionales y horas extras, sujetas a la posibilidad real de operar. Relata experiencias de fiscalización, multas, paralización de trabajos y eventualmente término de contrato. Identifica también que existen obligaciones de calidad, seguridad y otras condiciones de obra.

**Interpretación técnica:**
- La ruta crítica se calcula por dependencias, duración, calendario y holguras; **no equivale automáticamente a “obra gruesa”**. Una instalación o terminación también puede ser crítica.
- Mover una cuadrilla puede reducir tiempos ociosos y aun así no recuperar el plazo final. Mostrar ambos resultados por separado.
- Las 5 UTM diarias, las retenciones de pagos, las facultades de término y otras condiciones que menciona representan su relato. No se comprobó su aplicación a un contrato particular y no deben codificarse como reglas universales.
- No ampliar el MVP hacia multas, seguridad o decisiones de paralización de obra; contextualizan el impacto, no son prestaciones comprometidas.

### A5. Garantías: alcance y revisión contractual

> Porque puede ser que a lo mejor yo hago un edificio, pero después voy a hacer casas. Entonces la garantía que yo tenía era para el edificio, no por las casas, ¿cachái? Entonces puede que se mantenga el mismo.

> Entonces, si el proyecto crece y involucra la partida que yo tengo contigo, lo más probable es que se tenga que hacer nuevamente un contrato, ¿cachái?

> Y eso lo ve el administrador de obra. Él es el que pone la firma, el que da la cara y dice "sí".

Explica que un incremento del proyecto puede afectar las partidas contratadas, los plazos o los montos. En un cambio de gran envergadura podría negociarse un nuevo contrato o revisarse el existente. Si se agregan partidas independientes, las garantías originales eventualmente no cambian. Identifica como interlocutores al administrador de obra y al gerente de construcción.

**Implicancias:**
- No recalcular todas las garantías al detectar cualquier ampliación.
- Identificar alcance/cobertura de cada obligación, documento aplicable, versión, condiciones de modificación y responsables.
- Diferenciar una garantía afectada, una no afectada y un cambio ambiguo que requiere análisis humano.
- La renegociación o sustitución contractual es una posibilidad descrita, no una exigencia universal.
- El administrador es un actor operativo relevante según esta entrevista; tesorería sigue siendo **dueño hipotético** del agente en la constructora, por confirmar.

### A6. Carta Gantt, nueva planificación y curva S

> Yo, por ejemplo, tengo un proceso que se llama curva S, y la curva S controla lo planificado versus lo ejecutado.

Describe que, cuando la obra cambia de envergadura, se controla contra la nueva carta Gantt y planificación, mediante la coordinación del ITO, jefe de terreno y administrador.

La curva S es utilizada por el entrevistado para contrastar, en un gráfico, el avance planificado y el ejecutado y advertir desviaciones.

**Implicancias para Reagenda:** la capacidad básica de detectar atraso ya existe en las herramientas actuales. El diferencial no debe ser dibujar otra curva S, sino anticipar el efecto de una contingencia de materiales, explicarla y producir una propuesta de recuperación. Conservar línea base y revisiones; no reemplazar retrospectivamente el plan original. La curva S se calcularía solo si hay datos de avance y una ponderación definida; una simple fracción de tareas terminadas no necesariamente equivale a avance físico ponderado.

**Límite para Garantía Viva:** el entrevistado volvió a explicar control constructivo, no cómo lleva un registro documental de vigencias, renovaciones y montos de cada garantía. No confirmó si ese trabajo se realiza manualmente ni cuánto tiempo consume.

### A7. Calidad, inspección, recepción y consecuencias

> obviamente en una obra muy grande no te da el tiempo como pa recorrerla toda

> Porque está bien confiar en el equipo, pero no podís confiar ciegamente; siempre tenís que estar corroborando lo que se está ejecutando.

> Entonces no hay... y como te decía también, se deja escrito en el manifold o el libro de obra: "Ya, yo recepcioné, recibo conforme".

> Y además cuando yo recepciono un trabajo, el término de una partida, además activo una cadena completa que viene detrás, po.

> o sea, perdiste tiempo, perdiste plata y tenís que hacerla de nuevo, volver a meter plata, volver a meter tiempo.

El entrevistado distingue la ejecución, supervisión del proceso constructivo, pruebas de funcionamiento y la recepción. Describe instalaciones eléctricas, sanitarias, sistemas de detección, gas, ascensores y estructura como ejemplos de partidas que pueden requerir diferentes verificaciones. Esos ensayos físicos solo los realizan personas competentes según normas y protocolos aplicables; sus detalles no se incorporan como instrucciones.

En obras grandes se divide la supervisión por sectores; capataces y supervisores reportan avances, y el responsable verifica. La recepción deja constancia en el libro de obra y puede activar actividades posteriores o trámites de pago. Si se aprueba un trabajo que después resulta defectuoso, puede haber retrabajos, pérdidas, retrasos y consecuencias profesionales. No se verifica un caso particular ni se atribuye automáticamente responsabilidad legal.

### A8. Síntesis: terminación no es recepción

> Y en verdad la hueá claro, se ve construida, pero no está funcionando, no está... eh... funcional, ¿cachai?

> Y si funciona, ahí tú recién: «Ya, sí», se recepciona al final.

Corrige la distinción entre **jefe de terreno** y jefe de obra. Menciona cuatro roles que, según su experiencia, intervienen en las recepciones:

- Administrador de obra.
- Jefe de terreno.
- Jefe de control de calidad.
- ITO por parte del mandante.

Un reporte de término no debe confundirse con comprobación de calidad ni con aprobación formal. La facultad de firmar y el conjunto de controles requeridos dependen de cada proyecto, contrato y tipo de partida. El agente no puede tratar esta lista como autorización universal ni aprobar una instalación por una fotografía, por OCR o por detectar una firma visualmente.

**Implicancia para Antes de Tapar:** cruzar fechas de cierre/actividad sucesora con el estado autorizado de protocolos de cada unidad, solicitar lo faltante, escalar anomalías y sugerir una secuencia alternativa. La decisión técnica de recepción permanece en humanos autorizados.

## 3. Qué cambia respecto de los documentos 07, 08 y 09

| Afirmación previa | Actualización | Evidencia / estado |
|---|---|---|
| Todavía no hemos entrevistado a una constructora. | Se dispone de una entrevista exploratoria a un profesional que tiene empresa. | E; A1–A8, n=1 |
| El primer movimiento siempre es reasignar cuadrilla. | Se usan estrategias de diversificación y suministro alternativo, y se anticipan o reordenan actividades según factibilidad. No se ha determinado un orden universal. | E; A1–A4 |
| El proveedor no avisa hasta que falla. | La entrevista confirma atrasos y consultas de stock, pero no cuantifica ni establece si los avisos fallidos son habituales. | H pendiente |
| Eliminar el retraso equivale a evitar el costo de una cuadrilla parada. | Separar impacto sobre plazo, costos y quién soporta el costo según contrato/subcontrato. | E + H |
| La curva S o visualización de avance sería la innovación. | Es parte del proceso que ya usa el entrevistado. Se debe construir una decisión operacional sobre una contingencia. | E; A6 |
| Nadie conecta compras con planificación. | Hay competidores internacionales que conectan materiales y fechas de instalación. En Chile hay gestión de compras, restricciones y planificación. | D; ver §4 |
| La garantía siempre cambia si crece el contrato. | Importa la cobertura y el cambio real de obligaciones. Puede no requerir cambio o exigir revisión/renegociación. | E; A5; D para casos públicos específicos |
| La administración de garantías se hace manualmente. | A5/A6 no confirmaron el método de registro ni su carga. | H pendiente |
| No existe control de calidad conectado con planificación. | Existe documentación pública de Calidad Planner y capacidades de liberación/bloqueo de otros referentes. | D; ver §4 |
| Una partida termina y puede continuarse. | Terminada/reportada, inspeccionada y aprobada son estados distintos. | E; A7–A8 |

## 4. Investigación de mercado — actualización del panorama competitivo

### 4.1 Reagenda, Track 2 (obra) con conexión a Track 3 (cadena de valor)

Las fuentes son páginas comerciales o documentación pública consultadas en la investigación del 16 de diciembre; **no se han probado los productos, ni se ha verificado la totalidad de funciones, clientes o presencia en Chile.**

| Referente | Mercado | Capacidad documentada o descrita | Consecuencia |
|---|---|---|---|
| [BorK](https://bork.cl/ordenes-de-compra-ia/) | Chile | Seguimiento de OC y contacto proactivo con proveedores. | El seguimiento por sí solo no diferencia. |
| [iConstruye](https://info.iconstruye.com/hubfs/Brochure-ICONSTRUYE-Gestion-de-Compras.pdf) | Chile | Gestión de compras, órdenes y recepción. | Integración potencial; no afirmar que deba reemplazarse. |
| [Plannit](https://www.plannit.cl/plataforma/) | Chile | Planificación, avance, riesgos y control del proyecto. | Competencia cercana del lado planificación. |
| [Bot el Constructor / CFO Austral](https://www.cfoaustral.cl/recursos/gestion-restricciones-construccion/) | Chile | Gestión de restricciones, coordinación y seguimiento por mensajería. | Aporta evidencia de herramientas de coordinación existentes. |
| [Krane](https://www.krane.tech/) | Internacional | Agentes para consultar proveedores, coordinar entregas y vincular materiales con instalación. | **Competidor más cercano**. No afirmar que el vínculo material-plan sea novedoso por sí solo. |
| [ConstructivIQ](https://constructiviq.com/faq/) | Internacional | Integra submittals, programación y procurement; recalcula fechas de necesidad. | Demuestra que la sincronización ya existe afuera. |
| [ALICE Agent](https://www.alicetechnologies.com/construction-schedule-agent) | Internacional | Reprogramación y optimización de cronogramas con IA y aprobación. | Debe diferenciarse por el flujo de contingencia y restricciones locales. |
| [delegAIte](https://www.delegaite.co/store/building-material-delivery-tracking-agent) | Internacional | Ficha de agente de seguimiento de material y programación. | Ficha comercial, no evidencia de adopción. |
| [construction-delay-ai-workflows](https://github.com/MilesWeberman/construction-delay-ai-workflows) | Internacional | Piloto de análisis de retrasos y opciones de recuperación. | Referencia técnica; no demuestra clientes. |

**Posicionamiento defendible (H/P):** una capa liviana de recuperación de planificación de corto plazo especialmente centrada en obra: desde un compromiso de suministro hasta una reasignación viable de recursos y un cambio aprobado/registrado. La integración con Excel/CSV y herramientas existentes reduce la fricción de entrada. La diferenciación debe demostrarse, no asumirse.

### 4.2 Garantía Viva

| Referente | Hallazgo | Implicancia |
|---|---|---|
| [Ademis Garantías](https://garantias.ademis.cl/) | Plataforma chilena que centraliza garantías, alertas, renovaciones y cumplimiento de bases. | Actualiza el estado no verificado de Ademis en el documento 08. Competidor directo. |
| [Control ObraX](https://controlobrax.cl/) / [ConstruIT](https://www.construit.cl/) | Gestión de garantías o alertas dentro de software de obra, según documentación previa. | Una agenda de vencimientos no diferencia. |
| [Briq — Surety Bond](https://briq.ai/acu/object/surety-bond) | Guía de reconciliación de garantías con cambios contractuales. | Referente conceptual, no prueba de implementación en clientes. |
| [IFS — Indemnity Management](https://docs.ifs.com/ifsclouddocs/25r2/lang/en/IndemnityManagement/AboutIndemnityManagement.htm) | Gestión de instrumentos/obligaciones. | Referencia financiera de alcance más general. |

Diferencial hipotético: análisis versionado de cambios, identificación de garantías afectadas, reglas trazables, verificación de la nueva documentación y gestión de corrección, con aprobación humana. No emitir garantía, comprobar autenticidad ni decidir automáticamente por un banco.

### 4.3 Antes de Tapar

| Referente | Hallazgo | Implicancia |
|---|---|---|
| [Calidad Planner / Calidad Cloud](https://ccloud.zendesk.com/hc/es/articles/115002763032-Calidad-Planner) | Ya relaciona avance y control de calidad por unidad/zona. | Competencia local más cercana; invalida afirmar que nadie cruza calidad y planificación. |
| [Control ObraX — ITO](https://controlobrax.cl/software-para-ito-inspector-tecnico-de-obra.html) | Protocolos y liberaciones de partidas. | Diferenciarse de registrar y firmar. |
| [CalidPro](https://calidpro.com/) | Digitalización de solicitudes de inspección y liberación. | Complementar herramientas existentes. |
| [Procore — Blocking functionality](https://support.procore.com/faq/what-is-blocking-functionality-in-an-action-plan) | Acciones con bloqueos de pasos. | No afirmar que la capacidad de bloquear es inédita. |
| [InEight — Plan User Guide](https://learn.ineight.com/Plan/Content/Resources/PDFUserGuides/Plan%2025.9-WP.pdf#page=80) | Secuencias de trabajo y puntos de control (*hold points*). | Referente internacional relevante. |

Diferencial hipotético: orquestación proactiva entre programación y herramienta de calidad, solicitando evidencia antes del cierre y proponiendo una alternativa que respete la disponibilidad de la cuadrilla. No construir un gestor documental genérico ni otro sistema completo de fiscalización.

## 5. Reagenda — definición de producto recomendada

### 5.1 Problema y usuario

**Problema:** un incumplimiento de abastecimiento puede dejar trabajo programado sin recursos suficientes. La detección a partir de reportes de avance puede ser tardía. La decisión de recuperación requiere revisar qué actividades quedan afectadas, si hay holgura y qué trabajo realmente se puede hacer con los recursos disponibles.

**Dueño propuesto:** jefe de terreno o responsable de planificación de la constructora, con apoyo de compras, bodega y administrador de obra.

**Comprador hipotético:** administración de obra/gerencia de operaciones. El profesional entrevistado confirmó mecanismos del problema, pero **no se comprometió a comprar ni a realizar un piloto**.

**Propuesta de valor:** evitar o reducir tiempo ocioso y retrasos mediante seguimiento proactivo de compromisos de suministro y replanificación verificable. No prometer evitar todos los retrasos.

### 5.2 Las cinco preguntas exigidas por las bases

| Pregunta | Respuesta para Reagenda |
|---|---|
| ¿Quién es su dueño? | Responsable de planificación/jefe de terreno; compras apoya el abastecimiento; administrador define facultades. |
| ¿Cuándo actúa? | Al revisar próximos requerimientos (horizonte configurable, propuesta inicial: dos semanas), al acercarse una entrega sin confirmar y al recibir una respuesta/cambio. |
| ¿Hasta dónde llega solo? | Consulta y seguimiento por canales autorizados, interpreta mensajes, evalúa impacto y propone. No declara recepción sin evidencia, no sustituye material ni compra o cambia el plan oficial sin aprobación. |
| ¿Cómo se corrige? | Permite corregir asociación OC/actividad, cantidad, fecha, unidad, estado o restricciones; recalcula y registra la corrección. Rechazo o revocación de propuesta no debe alterar el plan por sí solo. |
| ¿Qué necesita en una empresa real? | Programa vigente, dependencias y calendario; OC y entregas; consumo/stock y reservas; cuadrillas, habilidades, disponibilidad y frentes liberados; acceso autorizado a comunicaciones y responsables. |

### 5.3 Flujo agéntico

```mermaid
flowchart TD
    A[Programa + entregas + stock autorizado] --> B[Detectar requerimientos próximos]
    B --> C[Solicitar confirmación al proveedor]
    C --> D[Interpretar respuesta y conservar evidencia]
    D --> E[Calcular disponibilidad y actividades afectadas]
    E --> F{Existe contingencia}
    F -->|No| G[Registrar y continuar seguimiento]
    F -->|Sí o incierto| H[Evaluar frentes alternativos y restricciones]
    H --> I{Alternativa factible}
    I -->|No| J[Escalar con causa y datos faltantes]
    I -->|Sí| K[Proponer cambio y mostrar impacto]
    K --> L{Responsable aprueba}
    L -->|No o corrige| M[Registrar y recalcular si corresponde]
    M --> E
    L -->|Sí| N[Crear versión del plan y notificar]
    N --> B
```

La arquitectura debe actuar con restricciones. El LLM interpreta lenguaje y extrae datos, no decide por sí solo que una cuadrilla puede utilizar un frente.

### 5.4 Alcance y prioridades de implementación

| Prioridad | Componente | Entregable |
|---|---|---|
| P0 | Importación | CSV/Excel con actividades, materiales, órdenes, recursos y dependencias; datos sintéticos rotulados si no existe caso real. |
| P0 | Seguimiento | Solicitud y recepción de respuesta real en canal de prueba controlado. |
| P0 | Extracción | Interpretar fecha, cantidad parcial, producto, OC y nivel de incertidumbre; validación de esquema. |
| P0 | Motor determinístico | Detectar faltantes, comprobar dependencias, restricciones de frente, stock, calendario y cuadrilla; generar alternativa local. |
| P0 | Aprobación y acción | Aprobar/rechazar/corregir; persistir nueva versión y enviar una notificación real de prueba. |
| P0 | Trazabilidad | Evidencia de entrada, cálculos, motivo, cambios y usuario autorizante. |
| P1 | Impacto | Comparar fechas previstas y holguras en un conjunto de actividades acotado, sin prometer optimización global. |
| P1 | Visualización | Línea base frente a plan propuesto. Curva S solo si hay avance ponderado y confiable. |
| P2 | IFC / openBIM | Importación de un modelo de ejemplo y asociación a actividades, si el tiempo y datos lo permiten. |
| Fuera | ERP / creación BIM / compras automáticas | No emitir OCs, no negociar ni sancionar proveedores automáticamente. No reconstruir todos los sistemas de la empresa. |

### 5.5 Datos mínimos (modelo propuesto, no final)

| Entidad | Campos mínimos |
|---|---|
| Project | ID, timezone, calendario laboral, versión de línea base |
| Activity | ID estable, frente/zona, descripción, inicio, duración, predecesoras, estado, recursos necesarios, versión del plan |
| Material | ID/SKU canónico, unidad, especificación, equivalencias aprobadas |
| MaterialRequirement | actividad, material, cantidad, fecha de necesidad |
| DeliveryCommitment | OC, proveedor, material, cantidad, ETA, estado, fuente, fecha de última confirmación |
| Stock | material, unidad, disponible físico, reservado, fecha de actualización |
| Crew | ID, disponibilidad, habilidades, capacidad, restricciones |
| Workfront | zona, estado de liberación, restricciones, evidencia |
| Incident | evento, texto o documento de origen, extracción, evaluación de impacto |
| ReplanProposal | versión de origen, actividades originales y propuestas, impactos, restricciones comprobadas, estado de aprobación |
| AuditEvent | acción, emisor, fecha, entrada, resultado, correlación, clave de idempotencia |

Distinguir `confirmed` de `received`, y `unknown` de `unavailable`. La falta de información no autoriza asumir disponibilidad.

### 5.6 Motor determinístico: criterios verificables

1. Normalizar identificadores, unidades y fechas; resolver OC y material inequívocamente.
2. Reconstruir disponibilidad por fecha: stock físico inicial menos reservas/demandas previas más entregas que se permiten considerar para la **proyección**. No tratar una promesa futura como recepción física.
3. Comprobar cantidad de material por actividad, sin doble asignación.
4. Determinar actividad afectada y descendientes. Solo calcular ruta crítica/holguras si el conjunto de datos y calendario permiten hacerlo; de lo contrario, señalar incertidumbre.
5. Buscar frentes acotados de la misma cuadrilla que tengan material suficiente, duración compatible, predecesoras completas, frente habilitado, habilidades, capacidad y disponibilidad verificadas.
6. Evitar doble asignación de personas, frentes incompatibles, adelantar actividades sin prerrequisitos o asumir horarios no autorizados.
7. Comparar alternativas por factibilidad, impacto en fecha, horas de ocupación previstas y cambios al programa. No asignar ahorros monetarios sin entradas verificadas.
8. Emitir explicación, restricciones comprobadas, evidencia y datos faltantes. Puede no existir alternativa.
9. Al aprobar: verificar nuevamente versión/disponibilidad, persistir nueva revisión, notificar, conservar línea base y registrar IDs. Si se repite el mensaje, no duplicar stock ni acciones.

### 5.7 Caso de demo A — existente en la propuesta del repo (S)

Adaptación de [Reagenda](propuestas/reagenda.md). Toda esta obra y sus cantidades son **datos sintéticos**, no una obra real verificada.

- OC-1043: 120 planchas RH para dos frentes de tabiques.
- Respuesta del proveedor en vivo: se confirmaron 70 para el miércoles; 50 llegarían el lunes siguiente.
- Piso 5, ala norte: 65 planchas necesarias. Quedan 5 de las 70 proyectadas.
- Piso 5, ala sur: 55 necesarias. Con solo 5 restantes, faltan 50 hasta el lunes.
- El agente busca otra actividad compatible de la misma especialidad: por ejemplo, adelantar muros de otro frente que usan otro SKU, con stock libre y frente liberado verificados.
- Una de las opciones se rechaza porque falta liberar una actividad previa. Otra se acepta si satisface todas las restricciones.
- El jefe de terreno aprueba; el sistema guarda la nueva planificación y comunica el cambio. Si ninguna alternativa es viable, escala la incidencia.

No mostrar el stock prometido como material recibido; actualizar el modelo al recibirlo. No afirmar que se evitó toda desviación del plazo solo por ocupar la cuadrilla.

### 5.8 Caso B — inspirado por la entrevista (E + S)

A1 describió la necesidad ilustrativa de 30.000 m² y la posibilidad de dividir el suministro en tres entregas de 10.000 m². Puede utilizarse un **fixture sintético** que modela esas cantidades, con una desviación de la segunda entrega. El evento tardío, la obra, actividades, costos, recursos y alternativas específicas se inventan para la prueba; no son un proyecto comprobado del entrevistado.

El agente debería comprobar si los m² de cada fecha permiten ejecutar los sectores previstos; no sustituir producto sin equivalencia técnica aprobada. Si solo existe un proveedor, anticipar impacto y buscar reprogramación o escalar.

### 5.9 Pruebas de aceptación

| ID | Entrada | Salida esperada |
|---|---|---|
| T01 | Confirmación completa y a tiempo | Sin alerta falsa; registrar compromiso. |
| T02 | 70 de 120, resto después de fecha de necesidad | Déficit de 50 tras asignación a frentes; incidencia explicable. |
| T03 | Mensaje ambiguo o no identifica OC | Preguntar/aclarar; no inventar dato ni liberar actividad. |
| T04 | Material disponible pero frente con dependencia pendiente | No recomendar ese frente. |
| T05 | Frente liberado, recursos distintos de los disponibles | Descartar por incompatibilidad. |
| T06 | Alternativa viable con misma cuadrilla | Mostrar propuesta sin alterar plan hasta aprobación. |
| T07 | Responsable corrige una fecha o restricción | Recalcular, conservar evidencia y versiones. |
| T08 | Rechazo | No modificar programa operativo ni enviar instrucciones de cambio. |
| T09 | Aprobación válida | Guardar nueva versión y notificar en canal de prueba. |
| T10 | Evento repetido o aprobación obsoleta | Idempotencia o nueva validación; no duplicar movimientos/stock. |
| T11 | Sin opción viable o falta dato de cuadrilla | Escalar; no inventar alternativa. |
| T12 | Actividad no crítica vs crítica con información suficiente | Distinguir impacto local y fecha de término proyectada. |

### 5.10 Arquitectura orientativa y reparto de trabajo

No es necesario construir microservicios. Elegir stack habitual del equipo; propuesta simple: aplicación web (Next.js/TypeScript o equivalente), API/orquestador, persistencia (SQLite/PostgreSQL), importador CSV/Excel, proveedor LLM con salida estructurada y un canal de prueba. Motor de reglas en código con tests, separado de extracción y presentación.

- TL/arquitecto: modelo, decisiones de motor, integración.
- AI developer: extracción, agente y herramientas con validación.
- Full stack 1: API, persistencia, acciones y comunicación.
- Full stack 2: interfaz operativa, visualización, aprobación y estados.
- Product designer: experiencia, validez de escenarios, relato de demo y contacto con mentores.

No almacenar secretos en git, ni usar correos o teléfonos reales sin autorización. Si una integración externa falla, mantener canal de prueba legítimo y registrable, claramente identificado.

## 6. BIM / openBIM — posibilidad de evolución de Reagenda

### Conceptos

- **BIM (Building Information Modeling):** metodología para crear, intercambiar y gestionar información digital de un activo construido. Es más que un modelo 3D.
- **BIM 4D:** vincular elementos del modelo con actividades y tiempo del programa; puede apoyar la visualización de secuencias.
- **openBIM:** enfoque de interoperabilidad mediante estándares abiertos, no un formato único ni una aplicación.
- **IFC (Industry Foundation Classes):** esquema abierto de intercambio de objetos, relaciones, geometría y propiedades; puede contener información de cantidades y procesos si el modelo la incluye. No garantiza un programa de obra, stock, ETA ni un mapeo correcto a cada partida.
- **BCF (BIM Collaboration Format):** comunicación/coordinación de incidencias.
- **IDS (Information Delivery Specification):** expresar y comprobar requisitos de información.

Fuente: [buildingSMART — openBIM](https://www.buildingsmart.org/about/OpenBIM/) · [IFC](https://technical.buildingsmart.org/standards/ifc/) · [Descripción del flujo openBIM](https://www.buildingsmart.org/clarifying-the-openbim-workflow/).

### Aplicación potencial

1. Importar un IFC permitido para uso.
2. Extraer la estructura de edificio, pisos/zonas, elementos y cantidades cuando existan y sean confiables.
3. Asociar explícitamente los GUID de objetos/zonas a IDs de partidas o WBS. Registrar el origen y verificar el mapeo.
4. La carta Gantt/planificación sigue siendo la fuente de fechas y dependencias; compras y bodega aportan los compromisos y disponibilidad.
5. El agente puede resaltar zonas afectadas o publicar una incidencia BCF como evolución, sin sustituir herramientas BIM.

**Decisión de alcance:** el IFC es opcional, no bloqueante. La demo funcional debe funcionar con CSV/Excel aunque el modelo no exista o no contenga suficientes datos. No usar un visor 3D como sustituto de la acción agéntica. Si se incorpora, requerir un archivo de ejemplo de licencia comprobada y una correspondencia verificada con el programa.

## 7. Las otras dos propuestas — alternativas si Reagenda no consigue datos

### Garantía Viva (Track 3)

**Flujo:** recibir contrato y modificación → identificar obligación afectada → extraer cláusulas con página y fuente → calcular condiciones en código → contrastar documento recibido → solicitar corrección tras revisión humana → volver a verificar y registrar. Controlar versiones y diferenciar no afectado/afectado/ambiguo. No emitir garantía ni certificar autenticidad por leer un PDF.

**Caso documental público:** Resolución Exenta N.º 8223 del SERVIU Araucanía, 5 de septiembre de 2025, *Reposición Plaza Los Héroes, Pitrufquén*, licitación 712307-35-O123. La resolución menciona una garantía de 2.200 UF con vigencia original hasta 30/09/2025 y aumento de plazo de 45 días hasta 11/09/2025. Exige extender garantía y póliza al nuevo término más 30 días (fecha mínima según esa resolución: 11/10/2025). La diferencia respecto del documento original mencionado es de 11 días. Se puede usar como caso de extracción documental, **sin afirmar incumplimiento real**. La garantía corregida puede ser sintética rotulada. [Ver resolución pública](https://documentos.minvu.cl/server/api/core/bitstreams/dcd24d9c-7ab9-487f-a6fa-75c9beafe5f9/content).

No extrapolar los porcentajes/plazos ficticios de la demo del repo a todas las obras; depende de bases, contrato, tipo de instrumento y normativa aplicable. Ver [Decreto 75 del MOP](https://dgop.mop.gob.cl/uploads/sites/5/2025/03/DTO-75_01-DIC-2004.pdf) y [seguimiento histórico de Contraloría, Informe Final N.º 33 de 2011](https://dv-doc-trans.mop.gob.cl/auditoria/auditorias/Seguimiento_Informe_Final_N_33_de_2011.pdf) como antecedentes documentales, no como asesoría jurídica ni estadística actual de incumplimiento.

**Pendiente:** registro y frecuencia real de modificaciones/renovaciones, usuarios responsables, tiempos, integración y diferenciación ante Ademis.

### Antes de Tapar (Track 2)

**Flujo:** leer programa de próximos cierres → cruzar por unidad con protocolos y aprobaciones → pedir evidencia faltante al responsable → detectar documento asociado a otra unidad o estado inválido → solicitar revisión humana → notificar y recomendar reordenamiento solo entre unidades habilitadas.

| Caso ficticio | Estado | Conducta correcta |
|---|---|---|
| 701 | Protocolo y aprobación autorizada | Elegible para reordenamiento, sujeto a recursos/programación. |
| 702 | Prueba rechazada | Bloqueada; solicitar corrección. |
| 703 | Protocolo pendiente de aprobación | Bloqueada; solicitar revisión. |
| 704 | Documento de otra unidad | Bloqueada; pedir documento correcto. |

No aprobar un ensayo automáticamente, no deducir autenticidad de una firma desde una imagen y no autorizar pagos por cuenta del responsable. Definir criterios de aceptación con calidad/ITO según proyecto.

**Corrección de precisión normativa:** el [RIDAA, Decreto 50](https://www.bcn.cl/leychile/navegar?idNorma=207101) contiene verificaciones diferenciadas por tipo de instalación. La frase sobre pruebas antes de cubrir tuberías no debe presentarse como obligación universal de cualquier instalación sanitaria ni usarse fuera de su artículo/ámbito. Para el MVP, configurar un punto de detención conforme al protocolo específico aprobado.

**Pendiente:** determinar si el flujo proactivo y el reordenamiento ya están cubiertos por Calidad Planner/ObraX u otros sistemas usados por las constructoras; medir retrasos y retrabajos reales.

## 8. Información pública, acceso y datos faltantes

| Fuente | Qué permite obtener | Idea / uso |
|---|---|---|
| [Mercado Público](https://www.mercadopublico.cl/) | Fichas de licitación, bases y anexos publicados individualmente. | Contexto y documentos de las tres ideas. |
| [API ChileCompra](https://www.chilecompra.cl/api/) | Licitaciones, OC, compradores y proveedores; ticket de acceso. | Reagenda, referencias de compras. |
| [Descargas ChileCompra](https://datos-abiertos.chilecompra.cl/descargas) | Datos masivos de compras públicas. | No es necesario consumir API si el MVP importa un archivo. |
| [Manual CChC de buenas prácticas de planificación](https://old.cchc.cl/uploads/archivos/archivos/Buenas_Practicas_Planificacion.pdf) (pp. 41, 46) | Criterios de recursos, suministro y coordinación. | Reagenda, evidencia metodológica. |
| [Manual INIA — Cubicaciones y programación de obras](https://biblioteca.inia.cl/bitstreams/15387f99-bfcc-4256-a3bd-e68d680fb544/download#page=19) | Ejemplo de programa, rendimientos y recursos. | Reagenda, formato de referencia. |
| [Manual ITO del MINVU](https://www.minvu.gob.cl/wp-content/uploads/2019/05/DS_N_85_Manual_ITO_2007.pdf#page=99) | Formato P.3 de Carta Gantt. | Reagenda, plantilla de programa. |
| [Obra Pública Abierta — U. Central](https://obrapublicaabierta.ucentral.cl/Data/) | Contratos MOP, desviaciones de plazos y montos. | Garantía Viva; contexto de retrasos. |
| [Manuales técnicos DITEC MINVU](https://www.minvu.gob.cl/ditec/manuales-tecnicos-ditec/) | Manuales, especificaciones y control de calidad. | Antes de Tapar. |
| [Manual ITO MINVU — ficha F.1](https://www.minvu.gob.cl/wp-content/uploads/2019/05/DS_N_85_Manual_ITO_2007.pdf#page=155) | Formato de control/prerrecepción de instalaciones. | Antes de Tapar, formato real de referencia, no aprobación real. |
| [Resolución SERVIU 8223](https://documentos.minvu.cl/server/api/core/bitstreams/dcd24d9c-7ab9-487f-a6fa-75c9beafe5f9/content) | Modificación de plazo y requisitos de garantías en caso específico. | Garantía Viva. |

**Limitación decisiva:** los portales públicos de compras no entregan necesariamente el plan semanal interno de una constructora, los consumos/entregas reales de material, stock actualizado, reservas o disponibilidad de cuadrillas. La programación interna no se puede inferir de una OC. Para Reagenda hay que pedir una exportación anonimizada o construir un escenario sintético coherente. Los datos públicos pueden informar formato y contexto, no reemplazar ese problema de datos.

### Petición mínima a un mentor o al entrevistado

> ¿Tienen un ejemplo de programación semanal o carta Gantt en Excel con dependencias, una orden de compra y cantidades de materiales necesarias por partida? Si pueden compartirlo anonimizado, nos ayudaría a verificar qué datos tenemos y qué faltan para que el agente pueda proponer una reprogramación realista.

Si no hay tiempo o autorización, preparar un dataset de prueba rotulado como sintético, con relaciones y restricciones explícitas. No hace falta pedir información de clientes, presupuestos sensibles, teléfonos, RUT ni contratos confidenciales.

### Evidencia adicional de investigación anterior

- [Tesis Universidad de Chile — Last Planner en edificación](https://www.bimforum.cl/wp-content/uploads/2017/12/Gonzalez_Andrea2012.pdf) y [estudio SciELO (2011)](https://www.scielo.cl/scielo.php?script=sci_arttext&pid=S0718-915X2011000100005): fuentes históricas sobre restricciones de planificación, no tasa nacional actual.
- [CChC/CDT — Indicador de Productividad Laboral de la Construcción 2025](https://www.cdt.cl/bibliotecatecnica/estudio-y-analisis-del-indicador-de-productividad-laboral-de-la-construccion-2025): referencia sectorial de productividad; no usar como estimación del ahorro atribuible al agente.
- [Instituto de la Construcción — comité de recomendaciones PPR](https://www.iconstruccion.cl/somos/que-hacemos/comite-manual-de-recomendaciones-para-instalacion-de-tuberias-de-ppr-en-edificacion/): antecedente histórico de problemas sanitarios y calidad, no incidencia actual ni cuantificación de defectos evitables por el sistema.

## 9. Validación pendiente y elección durante el evento

No extender la entrevista solo por acumular más información. Preguntar en la mentoría lo que cambie el alcance o el go/no-go.

| Prioridad | Pregunta | Decisión habilitada |
|---|---|---|
| 1 | ¿Cómo cruzan hoy OC/entrega/stock con fecha de necesidad y actividad? ¿Qué parte es manual y con qué sistema? | Determinar diferenciación real. |
| 2 | Cuando llega una entrega parcial, ¿cómo eligen otro frente y quién autoriza? ¿Pueden mostrar un ejemplo? | Validar que los criterios técnicos del motor reflejan obra real. |
| 3 | ¿Es posible obtener programa, requerimientos, stock y cuadrillas con nivel de detalle mínimo? | Go/no-go técnico. |
| 4 | ¿Qué incidencia recuerdan y cuánto tardaron en replanificar? | Línea base para medir valor, no extrapolar ahorros. |
| 5 | ¿Quién usaría y pagaría por esta funcionalidad? ¿Ya tienen una herramienta que la hace? | Producto comercial, no solo interés verbal. |

**Criterio go/no-go:**

- **Go Reagenda:** un escenario con datos coherentes, al menos una acción de seguimiento que funcione, alternativas factibles verificables y mentor que confirme pertinencia. El prototipo puede usar datos sintéticos si su procedencia se declara.
- **Ajustar alcance:** si no hay un programa completo, usar una ventana local de actividades y dependencias claramente delimitada; no afirmar optimización de toda la obra.
- **Alternativa:** Antes de Tapar si un protocolo real de referencia y datos de estados por unidad son más accesibles; Garantía Viva si se dispone de documentación pública y se valida un flujo diferencial ante competidores.

### Indicadores para un piloto posterior

- Tiempo desde aviso hasta evaluación y propuesta aprobable.
- Anticipación del faltante respecto a la fecha de necesidad.
- Proporción de alternativas que cumplen restricciones verificables (revisión por profesional).
- Tiempo ocioso potencial en el escenario, y posteriormente tiempo efectivamente evitado con seguimiento.
- Diferencia en plazo previsto (y real tras piloto) respecto a línea base.
- Aceptación de propuestas, motivos de rechazo y cantidad de correcciones manuales.
- Voluntad de uso y precio tras demostrar utilidad; no afirmar ventas ni contratos.

Modelo comercial a validar: suscripción por obra activa con usuarios/flujo de compras y planificación; integración con sistemas existentes. No se ha evaluado precio ni retorno de inversión real.

## 10. Rúbrica, reglas y calendario de la Hack

Fuente: Bases Generales Hack CChC 2026, versión 3 (archivo de las bases compartido por el equipo), secciones de desarrollos previos, evaluación y anexos 1–2. Ver [CONTEXT](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/CONTEXT.md) y [01 · Bases y estrategia](01-bases-y-estrategia.md).

| Peso | Preselección | Final |
|---:|---|---|
| 30% | Avance construido durante la hackathon | Demostración funcional |
| 25% | Pertinencia frente al desafío | Pertinencia y potencial de impacto |
| 25% | Calidad y adecuación de decisiones técnicas | Calidad y adecuación de decisiones técnicas |
| 20% | Valor de uso y experiencia | Claridad de presentación y uso previsto |

Cada criterio se califica en escala 1–7 con un decimal y se pondera. No confundir la comparación propia de este documento con la evaluación del jurado. Se acepta evidencia real o simulada; no se evalúa la estética como criterio autónomo.

- Inicio: viernes 18/12/2026 a las 16:00.
- Sábado 19: desarrollo y control de avance obligatorio.
- Domingo 20: entrega, demos de preselección, final y premiación. Cierre de jornada a las 14:00 según guía; las horas específicas de entrega/demo se comunican por separado. Priorizar congelar el caso feliz y fallido antes del domingo.
- La investigación y componentes preexistentes usados deben declararse según bases; la adaptación, integración y demostración de la solución debe realizarse durante el evento. No presentar trabajo previo no declarado.
- Mantener registro de commits reales, fuentes de datos y cambios construidos. Revisar las comunicaciones de organización respecto a entrega.

## 11. Pitch defendible

> En una entrevista exploratoria con un ingeniero que trabaja en construcción, identificamos que el suministro de materiales condiciona el avance programado y que, ante una entrega parcial o tardía, la obra puede tener que adelantar otro frente o asumir un atraso. Los equipos ya usan herramientas de planificación y control de avance. Reagenda pretende conectar el aviso de suministro con las actividades concretas, comprobar alternativas ejecutables y coordinar una decisión aprobada antes de perder tiempo. En la demo mostramos ese flujo completo con información nueva; los datos de prueba, límites y acciones quedan trazables.

**No decir:** “Somos los primeros en Chile”, “hemos eliminado los atrasos”, “un cliente ya se comprometió”, “el algoritmo asegura que no existan multas”, o “la IA aprueba protocolos de seguridad”. Son afirmaciones que no han sido demostradas.

## 12. Acción recomendada en el repo

1. Añadir este archivo como complemento a 07/08/09 sin borrar historia ni reemplazar las propuestas sin consenso.
2. Actualizar `00-LEEME.md` con el vínculo a este documento; si se ratifica la decisión, actualizar `IDEAS.md` y `05-decision-y-plan.md` indicando fecha, alternativa y razón.
3. Registrar evidencia de entrevista como cualitativa (una persona, ocho transcripciones) y distinguirla de fuentes públicas, hipótesis y datos sintéticos.
4. Cerrada la selección y autorizada por el equipo, acordar solamente el alcance P0 de Reagenda antes de empezar a implementar.
5. Incorporar licencias y procedencia de los datasets/componentes utilizados; no subir archivos confidenciales ni grabaciones.
6. Usar los audios como evidencia de problema y no como instrucciones técnicas/normativas sin verificación.

---

**Documento de trabajo para decisiones de producto y evidencia, no especificación contractual, normativa ni certificado de seguridad.** Fuentes comerciales y documentales recopiladas del análisis previo (16–18 de diciembre de 2026); no se realizó una nueva evaluación independiente de productos ni verificación de clientes al consolidar este archivo.
