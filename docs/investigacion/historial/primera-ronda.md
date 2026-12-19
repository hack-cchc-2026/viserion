# Primera ronda de ideas (12 de diciembre de 2026)

> ⚠️ **Documento histórico, no vigente.** Fue la primera ronda de ideas. El estado actual de cada idea (top 3, en reserva o descartada) está en [IDEAS.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/IDEAS.md#estado-de-todas-las-ideas).

> Se conserva para no repetir la investigación. Lo que ya no está vigente:
>
> | Lo que dice abajo | Lo vigente |
> |---|---|
> | Recomienda Control de Subcontratos. | Descartada por la competencia (ver [IDEAS.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/IDEAS.md)). |
> | Ranking con notas de 1 a 5 y pesos propios. | La decisión se toma con notas de 1 a 7 y los pesos oficiales del jurado. |
> | Plan B: agente de restricciones de la reunión semanal. | Reagenda ajustada se parece a esa idea, acotada a materiales. |
> | "Agente de postventa" sobre garantías de viviendas. | No confundir con **Garantía Viva**, que trata de garantías bancarias de contratos. |
> | Stack: Python con FastAPI. | Las propuestas actuales sugieren Next.js con TypeScript. El stack lo define el equipo. |
>
> Está escrita en primera persona por quien hizo esa ronda.

## TL;DR

**Recomendación: "Control de Subcontratos", un agente para la cadena de valor (track 3)** que cada mes revisa la carpeta laboral de cada subcontratista (Ley 20.123), la cruza con quién estuvo realmente en la obra y con el estado de pago, y le propone al administrador de obra cuánto pagar y cuánto retener, con el respaldo legal de cada decisión.

Por qué esta y no otra:

1. **Se parece a lo que ganó en 2025** (una norma concreta y un flujo real de obra, el DS 44), pero en un track distinto y con plata de por medio.
2. **El dolor es de plata y de riesgo legal**, que es lo que mueve a un gerente. Si la constructora no ejerce su derecho a retener, responde **solidariamente** por las deudas laborales y previsionales del subcontratista.
3. **La demo se puede hacer de punta a punta en 40 horas** con datos 100% sintéticos (que además es lo único legal, porque son datos personales de trabajadores).
4. **El punto donde el agente se detiene es obvio y vistoso**: propone la retención, pero la firma un humano. Eso responde las 5 preguntas casi solo.
5. **Es menos probable que otros equipos lo hagan** que los ejemplos que dio la organización (oferta desde licitación, restricciones de la reunión semanal, quiebre de stock), que seguro se van a repetir.

Plan B si los mentores no validan el dolor: **Agente de restricciones de la reunión semanal** (track 2). Plan C si queremos datos públicos reales: **Go/No-Go de licitaciones de obra con Mercado Público** (track 1).

## Cómo evalué las ideas

Cada idea se puntuó de 1 a 5 con los criterios de la rúbrica traducidos a preguntas prácticas:

| Criterio | Pregunta | Peso en mi puntaje | Por qué |
|---|---|---|---|
| Demo en 40 h | ¿Podemos mostrar el flujo completo funcionando el domingo? | 30% | Avance construido (30%) y demo funcional (30%) son lo que más pesa |
| Pertinencia | ¿Es un dolor real, frecuente y caro de una empresa socia? | 25% | Pertinencia 25% en ambas rondas |
| Agente, no chatbot | ¿Actúa solo ante un evento, tiene un límite claro y se corrige? | 20% | Las 5 preguntas son el corazón de la edición |
| Datos | ¿Hay datos públicos o es natural usar sintéticos? | 15% | La organización no entrega datos ni APIs |
| Diferenciación | ¿Cuántos de ~35 equipos harán lo mismo? | 10% | Un jurado que ve 5 veces la misma idea compara, y ahí gana el más pulido |

## Ranking

| # | Idea | Track | Demo 40 h | Pertinencia | Agente | Datos | Diferenciación | **Total** |
|---|---|---|---|---|---|---|---|---|
| 1 | Control de Subcontratos (Ley 20.123 + estado de pago) | 3. Cadena de valor | 5 | 5 | 5 | 4 | 4 | **4,75** |
| 2 | Agente de restricciones de la reunión semanal | 2. Obra | 5 | 5 | 5 | 3 | 2 | **4,40** |
| 3 | Go/No-Go y admisibilidad de licitaciones de obra | 1. Proyecto | 4 | 4 | 4 | 5 | 2 | **3,95** |
| 4 | Agente de postventa (garantías LGUC) | 3. Cadena de valor | 4 | 4 | 4 | 3 | 5 | **3,95** |
| 5 | Auditor de coherencia EETT, itemizado y planos | 1. Proyecto | 3 | 5 | 3 | 3 | 3 | **3,50** |
| 6 | Predicción de quiebres de stock en bodega | 2. Obra | 3 | 4 | 4 | 2 | 2 | **3,20** |

Abajo, cada idea en detalle. Al final, las que descarté y por qué.

---

## 1. Control de Subcontratos (ya existe en el mercado, ver arriba)

**Track:** 3, cadena de valor (relación constructora, subcontratista, trabajadores e instituciones previsionales). También toca el ejemplo oficial del estado de pago.

### El problema

- En una obra de edificación típica trabajan muchos subcontratistas (moldaje, enfierradura, instalaciones, terminaciones). Cada mes, antes de pagarles el estado de pago, la constructora debería verificar que pagaron sueldos y cotizaciones.
- La **Ley 20.123** da a la empresa principal el **derecho de información** y el **derecho de retención**: puede retener pagos al contratista que no acredite el cumplimiento y pagar directamente a los trabajadores o a las instituciones previsionales. Si **ejerce** esos derechos, su responsabilidad es **subsidiaria**; si **no** los ejerce, es **solidaria**. Esto aplica en cascada (contratista sobre subcontratista).
- La acreditación se hace con el **certificado F30-1** de la Dirección del Trabajo o con documentación equivalente: planillas de cotizaciones (AFP, AFC, Isapre/Fonasa, CCAF, mutual), liquidaciones firmadas, libro de remuneraciones y finiquitos de los despedidos.
- **Hipótesis a validar:** hoy esta revisión la hace a mano un área de "control laboral" o un tercero que certifica, con planillas Excel. Es lenta, se hace a destiempo (después de pagar) y no se cruza con quién entró a la obra. Es común que haya trabajadores que estuvieron en obra y no aparecen en la nómina del subcontratista, que es justo el riesgo que la ley carga a la constructora.
- Contexto que sirve en el pitch: el plazo promedio de pago en Chile es de **44 días**, 14 por sobre el legal, y la construcción registra más de seis veces más acuerdos para extender sus plazos de pago que para recibirlos (Ministerio de Economía). Construcción e infraestructura son el 17,7% de los arbitrajes del CAM Santiago en el primer semestre de 2026. La CChC reclama públicamente por atrasos de pago del Minvu y el MOP. Los pagos y la trazabilidad de compromisos son un tema vivo para la Cámara.

### El agente

Un agente que **cada mes, cuando un subcontratista sube su carpeta**, hace esto solo:

1. **Lee la carpeta** (PDFs y Excel): extrae trabajadores, RUT, remuneraciones imponibles, cotizaciones pagadas por institución, finiquitos.
2. **Cruza tres fuentes**: (a) la nómina declarada por el subcontratista, (b) el registro de acceso a la obra (quién entró y qué días) y (c) las planillas previsionales pagadas.
3. **Detecta brechas**: trabajador en obra sin cotización, cotización pagada por menos que la remuneración declarada, despedido sin finiquito, certificado F30-1 vencido o que no cubre el período, montos que no cuadran.
4. **Calcula una propuesta de retención** por subcontratista, con el detalle por trabajador y por institución, y cita la norma que la respalda.
5. **Prepara el estado de pago** del subcontratista: avance del período × precio unitario del contrato, menos anticipo, menos retención de garantía, menos retención laboral propuesta.
6. **Se detiene y pide aprobación** al administrador de obra (o al jefe de control laboral). Muestra las brechas con su evidencia y deja aprobar, editar o rechazar cada una.
7. **Después de la aprobación**, redacta el correo al subcontratista con lo que falta y el plazo, y deja registro (trazabilidad para una eventual fiscalización o juicio).
8. **Aprende de las correcciones**: si el humano rechaza una alerta, se registra el motivo y se ajusta la regla (por ejemplo, "este trabajador es del contratista principal, no del sub").

### Las 5 preguntas

| Pregunta | Respuesta |
|---|---|
| ¿Quién es su dueño? | El administrador de obra (o el área de control laboral de la constructora). Responde ante gerencia de operaciones y fiscalía. |
| ¿Cuándo actúa? | Cuando un subcontratista sube su carpeta mensual, y 5 días antes del cierre del estado de pago si alguien no la ha subido (recordatorio automático). |
| ¿Hasta dónde llega solo? | Lee, cruza, detecta, calcula y redacta. **Nunca retiene ni paga solo**: la retención y el pago los aprueba una persona. Tampoco decide si un despido es válido; solo marca que falta el finiquito. |
| ¿Cómo se corrige? | Cada alerta se puede aceptar, editar o rechazar con un motivo. Los rechazos quedan registrados y alimentan reglas por obra y por subcontratista. Todo cálculo muestra su origen (documento y página). |
| ¿Qué necesita en una empresa real? | Acceso a la carpeta del subcontratista (portal o correo), al control de acceso de la obra (torniquete, app o planilla) y a los contratos con sus precios unitarios. Integración con el ERP para el pago. Opcional: consulta del F30-1 en la DT. |

### Demo del domingo (3 minutos)

1. Dashboard de la obra "Edificio Los Aromos" con 6 subcontratistas sintéticos: 4 en verde, 2 en rojo.
2. Arrastramos la carpeta de marzo de "Moldajes del Sur SpA" (PDFs sintéticos). En vivo, el agente la lee y en ~30 segundos muestra: 3 trabajadores entraron a la obra 12 días y no tienen cotización; una AFP pagada por menos de lo declarado; un despido sin finiquito.
3. Propone retener $2.430.000 con el detalle por trabajador y la cita del artículo 183-C del Código del Trabajo.
4. El administrador rechaza una alerta ("ese trabajador es del principal"), aprueba el resto. El estado de pago se recalcula.
5. El agente redacta el correo al subcontratista y genera el PDF del estado de pago con la retención justificada.
6. Cierre: "Esta obra tenía $X en riesgo de responsabilidad solidaria. Hoy lo revisa un analista en Y horas; el agente lo dejó listo en 1 minuto para que una persona decida."

### Factibilidad en 48 h

- **Datos:** todo sintético, y eso es una virtud: son datos personales de trabajadores (Ley 19.628). Se generan con un script: contratos, nóminas, planillas previsionales, liquidaciones, registros de acceso, con errores sembrados a propósito.
- **Técnica:** un LLM con salida estructurada para extraer datos de PDFs; las reglas de cumplimiento y los cálculos van en código determinista (no los hace el LLM, eso es una decisión técnica defendible ante el jurado). Base de datos simple (SQLite o Postgres) y una interfaz web.
- **Lo difícil:** que la extracción de PDFs sea robusta. Mitigación: los PDFs sintéticos los controlamos nosotros; mostramos uno "feo" (escaneado) para probar robustez, pero la demo principal no depende de él.

### Pitch

"La ley le dice a la constructora: si no revisas, pagas tú. Hoy revisar es un Excel a fin de mes. Nuestro agente revisa cada carpeta el día que llega, la cruza con quién estuvo de verdad en la obra y le deja al administrador una propuesta de retención con su respaldo legal. El agente prepara; la persona decide."

### Riesgos

- **Que ya exista software de control laboral** (hay empresas que certifican cumplimiento laboral de subcontratistas). Respuesta: el diferencial es el cruce automático con el acceso a obra y con el estado de pago, y que actúa al llegar la carpeta, no a fin de mes. Validarlo con mentores.
- **Que el jurado lo vea como "papeleo" repetido de 2025.** Respuesta: no es seguridad, es flujo de pagos en la cadena de valor, y hay plata en juego.
- **Errores legales en el pitch.** Revisar con alguien que sepa de laboral antes del domingo, o pedirlo al mentor sectorial.

---

## 2. Agente de restricciones de la reunión semanal

**Track:** 2, obra. Es uno de los ejemplos oficiales.

### El problema

En el Last Planner System, cada semana se revisan las actividades de las próximas semanas y sus **restricciones** (falta un plano, no ha llegado el material, falta una aprobación del mandante, falta un permiso). Las restricciones se anotan en una planilla y se pierden: nadie hace seguimiento entre reuniones, se liberan tarde y la actividad no se ejecuta. **Hipótesis:** el porcentaje de plan cumplido (PPC) es bajo en muchas obras, y la causa principal son restricciones no liberadas a tiempo.

### El agente

1. **Escucha la reunión** (audio grabado o notas) y extrae actividades, restricciones, responsables y fechas comprometidas.
2. **Hace seguimiento entre reuniones**: escribe a cada responsable (correo, Telegram o WhatsApp simulado) dos días antes del plazo, pregunta si está liberada y registra la respuesta.
3. **Escala** al jefe de terreno si una restricción crítica no se libera y la actividad entra en la ventana de ejecución.
4. **Prepara la siguiente reunión**: agenda con lo pendiente, PPC de la semana y las causas de no cumplimiento.

### 5 preguntas, en corto

Dueño: el jefe de terreno o el encargado de planificación. Actúa al terminar la reunión y en fechas de plazo. Solo pregunta, registra y escala; **no reprograma** el plan. Se corrige editando las restricciones extraídas antes de enviarlas. Necesita la planilla de planificación de la obra y el canal donde ya conversa el equipo.

### Factibilidad y datos

Muy buena: grabamos una reunión actuada entre nosotros (5 personas = 5 roles), la transcribimos y el agente hace el resto. La demo es muy visual (llega el mensaje al celular de un jurado).

### Riesgos

- **Es un ejemplo oficial: muchos equipos lo van a hacer.** Para ganar hay que ser el más pulido o tener un ángulo distinto (por ejemplo, cruzar las restricciones con el inventario de bodega y los pedidos, para liberarlas solo).
- Transcribir audio de obra con ruido y jerga.

---

## 3. Go/No-Go y admisibilidad de licitaciones de obra

**Track:** 1, desarrollo del proyecto. Variante del ejemplo oficial "primera versión de una oferta".

### El problema

Una constructora mediana revisa decenas de licitaciones públicas al mes. Leer las bases toma horas, y una oferta puede quedar fuera por un documento o formato faltante (inadmisibilidad), aunque sea la mejor técnicamente.

### El agente

1. **Cada mañana** consulta la API de Mercado Público por licitaciones nuevas de obras que calcen con el perfil de la empresa (rubro, región, monto, registro de contratistas).
2. Lee las bases y arma una **matriz de admisibilidad**: cada documento exigido, formato, garantías (seriedad, fiel cumplimiento), plazos, criterios de evaluación y sus pesos.
3. Da una **recomendación Go/No-Go** con razones (experiencia exigida vs. la de la empresa, plazo, garantías, riesgo).
4. Si es Go, arma la carpeta: checklist, borradores de anexos, calendario de hitos (consultas, visita a terreno, cierre).
5. **Se detiene** para que el gerente de estudios decida presentarse.

### Datos

El mejor de todas las ideas: la **API de Mercado Público** es pública (ticket gratis con Clave Única, 10.000 consultas diarias). Las bases en PDF se bajan del portal. Desde diciembre de 2025 hay un módulo nuevo para licitaciones de obras del MOP y el Minvu.

### Riesgos

- **Muy probable que varios equipos lo hagan** (es el ejemplo más obvio).
- La API no entrega bien los adjuntos: puede que haya que bajar las bases a mano para la demo.
- **Pedir el ticket antes del evento** (toma tiempo y requiere Clave Única de una persona del equipo). Eso no es trabajo de desarrollo, pero conviene declararlo igual.

---

## 4. Agente de postventa

**Track:** 3, cadena de valor (inmobiliaria, constructora, subcontratistas y propietarios). También podría ir en obra (calidad).

### El problema

La Ley General de Urbanismo y Construcciones hace responsable a la inmobiliaria por fallas de la vivienda nueva: **3 años** para terminaciones, **5 años** para instalaciones y **10 años** para la estructura. Los reclamos llegan por correo, teléfono y SERNAC; hay que clasificarlos, ver si están en garantía, asignarlos al subcontratista que hizo la partida, agendar la visita y cobrarle al subcontratista. Cada reclamo mal gestionado es reputación y, a veces, juicio.

### El agente

Recibe el reclamo (texto + fotos), clasifica la falla y la partida, revisa si está en plazo de garantía según la fecha de recepción del edificio, identifica al subcontratista responsable según el contrato de esa partida, propone visita, y al cerrar detecta patrones ("filtraciones en ventanas del lado norte en 14 departamentos") para avisarle a la oficina de proyectos.

### Por qué no es la primera

Es la más original y probablemente nadie más la haga, pero el dolor es de la inmobiliaria más que de la obra, y los mentores (de empresas socias) podrían verlo como un tema de atención al cliente y no de construcción. La visión por computador sobre fotos de fallas puede fallar en vivo.

---

## 5. Auditor de coherencia entre especificaciones, itemizado y planos

**Track:** 1. Variante del ejemplo oficial de inconsistencias entre especialidades.

Lee las especificaciones técnicas (EETT), el itemizado del presupuesto y los cuadros de los planos (terminaciones, puertas, ventanas) y detecta contradicciones: una partida especificada que no está presupuestada, un material distinto en la EETT y en el plano, cantidades que no cuadran. Actúa cada vez que se emite una nueva revisión del proyecto.

**Pertinencia muy alta** (los errores de proyecto se pagan caro en obra, y la CTeC y la CChC empujan BIM y su guía de IA para procesos AECO). **Pero la demo es difícil**: conseguir un set de documentos realista y coherente (salvo los errores sembrados) cuesta tiempo, y las inconsistencias geométricas entre planos de especialidades exigen BIM (IFC), que es mucho para 40 horas. Se parece además a lo que hace Revi, la herramienta de la propia CChC.

---

## 6. Predicción de quiebres de stock

**Track:** 2. Ejemplo oficial.

Cruza el programa de obra, el consumo histórico y los plazos de entrega de proveedores para anticipar faltantes y generar la solicitud de compra. **Problema principal:** sin datos reales, la "predicción" sobre datos sintéticos no convence a un jurado técnico (se nota que el modelo aprendió lo que nosotros inventamos). Es mejor como módulo dentro de la idea 2 (una restricción "falta material" se cruza con bodega) que como proyecto propio.

---

## Ideas descartadas

| Idea | Por qué la descarté |
|---|---|
| Revisión de permisos de edificación o de declaraciones juradas (DS 10, vigente desde abril de 2026) | Es justo lo que hace **Revi**, la herramienta de la CChC con CENIA y Google. Competir con el producto del organizador es mala idea, y complementarlo exige conocer Revi por dentro. |
| Algo más sobre prevención de riesgos (charlas, AST, permisos de trabajo) | Fue el tema de 2025 y el ganador ya digitalizó el DS 44. El jurado lo va a comparar con Build & Serve. |
| Gestión de residuos de construcción (RCD) | Dolor real (pérdidas estimadas de US$315 millones al año, 7,2 millones de toneladas) pero el flujo con IA es débil y los datos difíciles. Buen tema para un pitch de impacto, no para una demo. |
| Carpeta para financiamiento bancario | Ejemplo oficial, pero el agente se reduce a una checklist de documentos; poca demo. |
| Detección de EPP o avance con visión por computador | Muy visto, depende de cámaras y datasets con licencia dudosa, y se cae en vivo. |
| Chatbot de normativa (OGUC, DS, NCh) | No es un agente: no actúa solo ni tiene dueño. Justo lo que las 5 preguntas buscan evitar. |

---

## Cómo armaríamos Control de Subcontratos (ya no vigente)

### Arquitectura

```
Carpeta del subcontratista (PDF/Excel)    Registro de acceso a obra    Contrato y avance
              │                                      │                         │
              ▼                                      ▼                         ▼
     Extracción con LLM  ─────────►  Base de datos (trabajadores, períodos, montos)
     (salida estructurada,                           │
      con cita de documento y página)                ▼
                                   Motor de reglas en código (Ley 20.123, cálculos)
                                                     │
                                                     ▼
                                   Agente: prioriza brechas, redacta, propone retención
                                                     │
                                                     ▼
                         Bandeja de aprobación (humano)  ──►  Estado de pago PDF + correo
                                                     │
                                                     ▼
                                       Registro de decisiones (trazabilidad)
```

- **El LLM extrae y redacta; el código calcula y decide qué regla se incumple.** Así los montos son exactos y auditables, que es lo que un jurado técnico y un abogado quieren ver.
- Stack sugerido (a decidir con el equipo): Python con FastAPI, un LLM con salida estructurada y uso de herramientas (por ejemplo Claude), SQLite, y un frontend simple (Next.js o Streamlit si queremos ir rápido).

### Roles para 5 personas

| Rol | Qué hace |
|---|---|
| Backend y agente (2 personas) | Extracción, motor de reglas, orquestación del agente |
| Frontend y demo (1) | Dashboard, bandeja de aprobación, estado de pago PDF |
| Datos y dominio (1) | Generador de datos sintéticos, reglas de la ley, validación con mentores |
| Producto y pitch (1) | Historia, cifras, guion de la demo, video de respaldo, las 5 preguntas |

Los roles concretos dependen de los perfiles de cada uno (pendiente en CONTEXT.md).

### Plan de las 40 horas

| Momento | Objetivo |
|---|---|
| Viernes noche | Esqueleto del repo, generador de datos sintéticos, un PDF extraído de punta a punta |
| Sábado 10:00 a 13:00 | **Validar el problema con los mentores** (¿quién revisa hoy?, ¿cuánto se demora?, ¿cuánto se ha pagado por responsabilidad solidaria?). Ajustar según lo que digan |
| Sábado tarde | Motor de reglas, cálculo del estado de pago, bandeja de aprobación |
| Sábado noche | Correo, PDF, registro de decisiones, pulir la demo |
| Domingo temprano | Ensayar la demo 5 veces, grabar video de respaldo, cerrar el pitch |

### Antes del evento (y qué declarar)

Todo lo que se presente se construye en el evento. Sí podemos, sin escribir código del producto:

- Elegir la idea y repartir roles.
- Leer la Ley 20.123 (artículos 183-A a 183-AE del Código del Trabajo) y entender el F30-1.
- Preguntar a conocidos en constructoras cómo lo hacen hoy (sin datos personales).
- Pedir el ticket de Mercado Público si vamos por la idea 3.

Si alguien escribe código o prepara datos sintéticos antes del 18, **hay que declararlo** en la declaración de estado inicial antes de la inducción del 15 de diciembre. Este documento es planificación, no desarrollo, pero conviene mencionarlo igual.

## Preguntas para los mentores sobre Control de Subcontratos (ya no vigentes)

1. ¿Quién revisa hoy el cumplimiento laboral de los subcontratistas en su empresa, cada cuánto y con qué herramienta?
2. ¿Han tenido que pagar por responsabilidad solidaria? ¿Cuánto, aproximadamente?
3. ¿Cruzan la nómina del subcontratista con el control de acceso a la obra?
4. ¿La revisión laboral bloquea el pago del estado de pago o se hace después?
5. ¿Qué tendría que mostrar este agente para que lo prueben en una obra?

## Fuentes

- Contexto del evento, rúbrica y antecedentes: [CONTEXT.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/CONTEXT.md)
- Dirección del Trabajo, certificado F30-1 y derechos de información y retención (Ley 20.123): https://www.dt.gob.cl/portal/1626/w3-article-93827.html
- Ley 20.123 en BCN: https://www.bcn.cl/leychile/navegar?idNorma=257655
- Trazabilidad de pagos en construcción (plazo promedio de pago, arbitrajes CAM, acuerdos de pago extendido), G5 Noticias, sept. 2026: https://g5noticias.cl/2026/09/12/dificultades-de-trazabilidad-de-pagos-y-compromisos-suman-presion-a-los-sectores-de-construccion-e-infraestructura/
- CChC y atrasos de pago del Minvu: https://www.24horas.cl/actualidad/economia/por-atrasos-de-pago-del-minvu-cchc-aseguro-que-hay-empresas-afectadas
- Atrasos de pago del MOP: https://www.df.cl/empresas/construccion/retrasos-del-mop-en-pago-impactan-operaciones-de-sus-facturas-en-la
- MOP, oficio sobre rechazo de facturas y estados de pago: https://dgop.mop.gob.cl/uploads/sites/5/2024/08/OFICIO_209_22-03-2024_establecen-que-no-resulta-procedente-rechazar-facturas-o-estados-de-pago.pdf
- Productividad de la construcción (Clapes UC): https://www.df.cl/economia-y-politica/macro/la-construccion-no-pasa-el-test-de-la-productividad-en-ultimas-dos-decadas
- Accidentes fatales 2021 a 2025 (construcción, 188 muertes): https://www.emol.com/noticias/Economia/2026/10/21/1214721/aumento-accidentes-fatales-laboral-isp.html
- Residuos de construcción (US$315 millones al año): https://eldesconcierto.cl/hoja-ruta/construccion-sostenible-chile-perdidas-us315-millones-al-ano-urgen-gestionar-residuos-el-diseno-n5464352
- DS 10 de declaraciones juradas y Ley 21.718: https://www.dlapiper.com/en/insights/publications/2026/02/chile-implements-affidavits-to-streamline-construction-permits
- API de Mercado Público: https://www.chilecompra.gob.cl/api/
- Módulo de licitaciones de obras MOP y Minvu en Mercado Público: https://www.chilecompra.cl/2025/12/con-nuevo-modulo-para-licitaciones-de-obras-publicas-del-mop-y-el-minvu-en-www-mercadopublico-cl-finaliza-la-implementacion-de-reforma-a-la-ley-de-compras-publicas/
- Plazos de garantía de viviendas (SERNAC): https://www.sernac.cl/604/w3-article-88276.html
- CTeC, guía de IA para procesos AECO (Edifica 2026): https://eldesconcierto.cl/hoja-ruta/ctec-presento-guia-ia-y-plataforma-comparar-obras-industrializadas-edifica-2026-n5463721
