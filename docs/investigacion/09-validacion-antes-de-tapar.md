# 09 · Validación de Antes de Tapar (nombre propuesto)

**Documento de trabajo · 15 de diciembre de 2026**

> **Sobre los nombres:** "Antes de Tapar", "Reagenda", "Garantía Viva" y los demás nombres de ideas de esta carpeta son **nombres propuestos por el equipo**, no productos que existan. Los nombres de empresas y software (CalidPro, Control ObraX, Procore, PlanRadar, Novade, etc.) sí son reales.

## La pregunta

¿El problema que resuelve Antes de Tapar (nombre propuesto) funciona así en una obra real? ¿Alguien ya lo resuelve?

**Respuesta corta:** el problema existe y tiene respaldo legal y de costos (las fallas sanitarias son la mayoría de los reclamos de postventa). Pero **digitalizar los protocolos de calidad ya está muy resuelto en Chile**: hay al menos siete software chilenos que lo hacen. La idea solo se sostiene si el agente hace algo que esas apps no hacen: **mirar el plan de los próximos días y coordinar a los dos subcontratistas (el que instala y el que tapa) antes del cierre**.

**Qué tan seguro es esto:** se basa en normas, manuales públicos y páginas de productos. **No hemos entrevistado a nadie de una constructora.** Todo lo marcado como *hipótesis* se confirma o se descarta con los mentores.

## 1. Cómo dice la propuesta que funciona

Según [04 · Propuestas finalistas](04-propuestas-finalistas.md):

1. Se importa la planificación de un departamento y una lista de controles definida por un experto.
2. El agente detecta que el cierre de un muro sanitario está próximo y falta el registro de una prueba de estanqueidad.
3. Pide el documento. Recibe uno que es de otro departamento y lo observa.
4. Recibe el correcto y deriva al inspector, que aprueba.
5. Ejemplo ficticio: 8 departamentos × $350.000 de reparación = $2,8 millones de exposición.

## 2. Qué se sostiene

| Afirmación | Evidencia | Qué tan sólida |
|---|---|---|
| Hay que probar las cañerías de agua **antes de taparlas**. Es obligatorio. | Reglamento de instalaciones domiciliarias de agua potable y alcantarillado (DS 50 de 2003, MOP): "antes de ser cubiertas las tuberías, se efectuará una prueba de presión hidráulica". | Alta: es norma. |
| Hay que revisar la enfierradura antes de hormigonar. | Especificaciones técnicas públicas: "no se podrá hormigonar ninguna sección del edificio hasta que la ITO y el calculista den su visto bueno", anotado en el libro de obra. El Manual de ITO del MINVU clasifica hormigones y enfierraduras como partidas con posibles vicios ocultos. | Alta para obras públicas; en obra privada depende del contrato. |
| El control funciona por **autocontrol + inspección**: el contratista revisa lo suyo, pide inspección por escrito y la ITO revisa una parte. | Manual de ITO del Gobierno Regional de Santiago: "sistema de autocontrol impuesto al contratista y una inspección selectiva practicada por la ITO". | Alta para obras públicas. Hipótesis para obra privada. |
| Las constructoras grandes usan protocolos firmados por unidad. | Manual de procesos de una constructora chilena (DF/Almagro): prueba de presión por departamento, repetida después de construir los tabiques, registrada en el libro de obra sanitario y firmada por el capataz sanitario y el encargado de calidad. | Media: es un manual de una empresa, no una estadística. |
| Cuando algo queda mal tapado, sale caro después. | Estudio de la SISS: 58.379 reclamos de postventa en 37.236 viviendas (2006-2011). El **69% fueron de agua potable y alcantarillado** (filtraciones, baja presión, uniones mal hechas). | Media: es antiguo, pero el orden de magnitud es claro. |

## 3. Qué probablemente no funciona así (hipótesis)

| Supuesto de la propuesta | Lo más probable en una obra real | Por qué importa |
|---|---|---|
| La constructora controla con papel o planillas, y el agente llena ese vacío. | Muchas constructoras medianas y grandes ya usan una app de protocolos (CalidPro, Control ObraX, Calidad Cloud, Sisip, OnStageObra, etc.). | Si el agente solo digitaliza protocolos, compite con siete productos chilenos. Tiene que leer de la app que ya usan, no reemplazarla. |
| El problema es que "falta un documento". | El problema real es de **coordinación**: el que instala (sanitario) no pidió la inspección a tiempo, y el que tapa (tabiquero) llega igual porque está en el plan. Son dos subcontratistas distintos que no se hablan. | El valor está en cruzar el plan con el estado de los protocolos, por unidad, días antes. |
| El "inspector autorizado" libera. | En obra privada, quien libera día a día es el **encargado de calidad de la constructora** (o el jefe de terreno). La ITO del mandante revisa solo una parte. | Cambia quién es el dueño del agente y a quién le habla. |
| La exposición es 8 deptos × $350.000. | No encontramos un costo público por reapertura de muro. | Se mantiene como ejemplo ficticio y se dice en voz alta. |

## 4. Quién ya hace algo parecido

### Chile

| Empresa | Qué hace (según su página) | Qué no describe | Fuente |
|---|---|---|---|
| **CalidPro** | Liberación de partidas desde el celular, con formato digital de Solicitud de Inspección y Liberación (SIL), sin conexión. | No describe cruce con el plan de los próximos días ni avisos al subcontratista que tapa. No encontramos clientes publicados. | [calidpro.com](https://calidpro.com/) |
| **Control ObraX** | Protocolos por partida, ensayos, calidad por unidad y liberación de la ITO por enlace, dentro de un software de control de obra. | No describe un agente que pregunte o coordine solo. | [controlobrax.cl](https://controlobrax.cl/) |
| **Calidad Cloud** | Protocolos, checklists y no conformidades, con ocho módulos desde excavación hasta postventa. | Ídem. | [calidadcloud.com](https://www.calidadcloud.com/apps/calidad) |
| **Sisip Calidad** | Formularios de calidad con firma, dentro de un software para constructoras. | Ídem. | [sisip.cl](https://sisip.cl/) |
| **OnStageObra** | Gestión de calidad en obra; publica una opinión de Ingevec (constructora chilena real). | Ídem. | [onstageobra.cl](https://onstageobra.cl/) |
| **OneMake** | ERP para constructoras con módulo de calidad y protocolos generados con IA. | Ídem. | [onemake.ai](https://onemake.ai/) |
| **Foco Calidad** | Protocolos sin conexión. Su página muestra la app como "Próximamente". | Sin evidencia de uso. | [fococalidad.cl](https://fococalidad.cl/) |

### Estados Unidos

| Referente | Qué hace | Qué aprendemos | Fuente |
|---|---|---|---|
| **Procore** | Inspecciones con calendario: se programan por fecha o frecuencia y se crean con días de anticipación. | Las inspecciones van por fecha, no amarradas a "la actividad que tapa". No encontramos un bloqueo automático del cierre. | [Procore Support](https://support.procore.com/products/online/user-guide/project-level/inspections/tutorials/create-an-inspection-schedule) |
| **Fieldwire** | Formularios de inspección y solicitudes de inspección; usa el estado de las tareas para marcar etapas. | Su propio blog dice que si falla la inspección previa "el cierre se detiene", pero no dice que la app lo detenga sola. | [Fieldwire](https://fieldwire.com/blog/how-to-use-fieldwire-tasks-and-forms-for-inspections) |

### Europa y Oceanía

| Referente | País | Qué hace | Fuente |
|---|---|---|---|
| **PlanRadar** | Austria | Gestión de calidad por etapas y puntos de control. Competidor cercano según la investigación previa. | [PlanRadar](https://www.planradar.com/product/construction-quality-management/) |
| **Sitemate** (app de *hold points*) | Australia | App para "puntos de detención": etapas donde el trabajo debe parar hasta que alguien revise y apruebe. | [Sitemate](https://sitemate.com/uk/wp-json/wp/v2/posts/54525) |

### Asia

| Referente | País | Qué hace | Fuente |
|---|---|---|---|
| **Novade** | Singapur | Desde 2021, "Request for Work Inspection": una solicitud agrupa varias inspecciones por ubicación y se cierra cuando todas están aprobadas. | [Novade](https://www.novade.net/uk/new-rfwi-feature-in-novade-quality/) |

### Conclusión de la competencia

- **Registrar y firmar protocolos en digital** está resuelto en Chile y afuera. No hay que construir otra app de protocolos.
- **Solicitar una inspección** también existe (CalidPro, Novade, Fieldwire).
- **No encontramos** a nadie que, sin que se lo pidan, mire el plan de los próximos días, vea qué unidades se van a tapar sin protocolo liberado, persiga al subcontratista que debe pedir la inspección y le proponga al jefe de terreno en qué orden tapar. Puede existir dentro de algún producto sin estar en su página: hay que preguntarlo.

## 5. Propuesta ajustada

| | Propuesta original | Propuesta ajustada |
|---|---|---|
| Cuándo actúa | Cuando se acerca un cierre. | Todos los días revisa las actividades de "cierre" de los próximos 3 días hábiles (tapar tabique, hormigonar, cerrar cielo) y, por cada unidad, qué protocolos deben estar liberados antes. |
| De dónde saca los protocolos | Documentos subidos al agente. | De donde la obra ya los tiene: la app de calidad (exportación), una planilla o la foto del protocolo en papel. El agente lee los datos (unidad, prueba, fecha, firmas); no juzga si la prueba está bien hecha. |
| Qué hace solo | Pide el documento. | Pide al subcontratista que instaló (por ejemplo, el sanitario) que haga y registre la prueba; avisa al encargado de calidad que hay protocolos por firmar; observa documentos que no calzan (otra unidad, sin firma, sin fecha). |
| Qué propone | Derivar al inspector. | Al jefe de terreno: en qué orden tapar, dejando para después las unidades no liberadas, para que el tabiquero no quede parado ni tape lo que no debe. |
| Dueño | Encargado de calidad o jefe de obra, con inspector. | Encargado de calidad de la constructora. El jefe de terreno recibe la propuesta de orden. |
| Hasta dónde llega solo | Solicita y verifica datos. | Pregunta, recuerda, observa documentos y propone el orden. **Nunca libera una partida ni da por buena una prueba**: eso lo firma una persona. |

**Con quién compite después del ajuste:** las apps de protocolos son la fuente de datos, no el competidor. El valor nuestro es el cruce plan + protocolos por unidad y la coordinación entre dos subcontratistas antes del cierre. Se parece a Reagenda (nombre propuesto) en la lógica: mirar los próximos días y destrabar antes de que sea tarde.

## 6. Qué preguntar a los mentores

| # | Pregunta | Qué confirma o descarta |
|---|---|---|
| 1 | ¿Les ha pasado que se tapa un tabique o se hormigona sin el protocolo liberado? ¿Cuándo fue la última vez y qué costó? | Si el dolor es real y frecuente. |
| 2 | ¿Quién revisa hoy, antes de tapar, que la unidad esté liberada? ¿Con qué herramienta? | Si el cruce con el plan ya lo hace alguien o algún sistema. |
| 3 | ¿Usan una app de protocolos (CalidPro, Control ObraX, Calidad Cloud, otra)? ¿Les avisa antes de un cierre? | Si ya está resuelto en su empresa. |
| 4 | ¿Quién pide la inspección: el subcontratista que instala, el que tapa o calidad? | A quién le habla el agente. |
| 5 | ¿Qué pasa cuando el tabiquero llega y la unidad no está liberada? | Si el costo es cuadrilla parada, retrabajo o ambos. |

**Si las respuestas 2 y 3 son "ya lo hace la app" o "el encargado de calidad lo revisa cada mañana sin problemas", la idea no se sostiene y conviene pasar a Reagenda o Garantía Viva (nombres propuestos).**

## Fuentes

- Reglamento de instalaciones domiciliarias de agua potable y alcantarillado (DS 50 de 2003, MOP), en BCN: https://www.bcn.cl/leychile/Navegar?idNorma=207101&idParte=8658864&idVersion=2003-01-28
- Reglamento de instalaciones domiciliarias (copia de Essbio, artículo 103): https://www.essbio.cl/get-files/VTJGc2RHVmtYMS93N0RKcEhyZ0w0RHFZU25aL2JJaG1WalBoaWdTZ0UzUzZSUUdFdktIU0M1V2FrajJXc3VOZFkvSlFuSnY1bmd6eW55WnNqanplTU5WdURqOTlYMXNlcS9SUFA0UnVRcjQ9
- Manual de procesos DF (Almagro), pruebas de presión por departamento: http://corporativoweb.almagro.cl/Download/ClasifDoc/Calidad/DF-422.3.PDF
- Manual de Inspección Técnica de Obras del MINVU (DS 85 de 2007): https://www.minvu.gob.cl/wp-content/uploads/2019/05/DS_N_85_Manual_ITO_2007.pdf
- Manual de ITO del Gobierno Regional de Santiago (2025): https://intranet.gobiernosantiago.cl/wp-content/uploads/2025/04/R.e.-594-31.03.2025-Aprueba-Manual-de-Inspeccion-Tecnica-de-Obras-para-la-Ejecucion-Subtitulo-31_.pdf
- DS 236 MINVU, bases de contratación de obras SERVIU: https://www.minvu.gob.cl/wp-content/uploads/2019/05/DS_236_02_ACT_24_04_09.pdf
- Artículos 47 y 123 del DS 236: https://iura.cl/dto-236-minvu/47 y https://iura.cl/dto-236-minvu/123
- SISS, estudio de reclamos de postventa en instalaciones sanitarias: http://www.siss.gob.cl/586/w3-article-11853.html
- CalidPro: https://calidpro.com/
- Control ObraX: https://controlobrax.cl/
- Calidad Cloud: https://www.calidadcloud.com/apps/calidad
- Sisip: https://sisip.cl/
- OnStageObra: https://onstageobra.cl/
- OneMake: https://onemake.ai/
- Foco Calidad: https://fococalidad.cl/
- Procore, calendario de inspecciones: https://support.procore.com/products/online/user-guide/project-level/inspections/tutorials/create-an-inspection-schedule
- Fieldwire, tareas y formularios para inspecciones: https://fieldwire.com/blog/how-to-use-fieldwire-tasks-and-forms-for-inspections
- PlanRadar, gestión de calidad: https://www.planradar.com/product/construction-quality-management/
- Sitemate, app de hold points: https://sitemate.com/uk/wp-json/wp/v2/posts/54525
- Novade, Request for Work Inspection: https://www.novade.net/uk/new-rfwi-feature-in-novade-quality/
