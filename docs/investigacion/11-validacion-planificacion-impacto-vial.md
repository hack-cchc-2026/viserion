# 11 · Planificación e impacto vial: validación de una propuesta independiente

**18 de diciembre de 2026.** Investigación documental para Chile 2026–2027. Propuesta resultante: [Ventana Vial (nombre propuesto)](propuestas/ventana-vial.md). No depende de Reagenda ni de su integración. No se realizaron entrevistas nuevas, pruebas de productos ni simulaciones. La evaluación de artículos científicos se limita a sus resúmenes públicos; no se reproducen sus experimentos.

## Dictamen

**El problema tiene fundamento independiente; la oportunidad comercial todavía es una hipótesis.** Una gran obra modifica capacidad, accesos y desvíos durante meses. Su ejecución puede coincidir con otras intervenciones sobre las rutas alternativas. Hay trabajo real de preparación, revisión y comunicación de esos escenarios. Sin embargo, ya existen simuladores, software de coordinación y consultoras especializadas: no hay evidencia de un mercado vacío.

La propuesta defendible es un agente que, **cuando cambia una etapa de intervención vial, reúne sus antecedentes, detecta conflictos con las intervenciones conocidas y compara alternativas autorizables antes de preparar una versión para revisión**. El primer usuario sería una consultora de transporte o el coordinador vial de una contratista; no un conductor buscando una ruta.

Se recomienda avanzar a validación corta, condicionada a conseguir un profesional del área y datos de un caso. No se recomienda prometer optimización integral de Santiago, aprobación de un IMIV ni operación autónoma de tránsito.

## 1. Tres problemas distintos detrás de «maximización vial»

| Alcance | Decisión | Evaluación para el equipo |
|---|---|---|
| Planificación estratégica | Dónde invertir, qué corredor construir y con qué demanda futura. | Relevancia alta; exige modelos territoriales, evaluación social y datos que exceden 40 horas. PTV Visum ya aborda planificación de redes [S7]. |
| Impacto de un desarrollo | Qué efecto tendrá un proyecto y qué mitigaciones necesita. | Categoría formal con consultoría y regulación; requiere antecedentes específicos y metodología aplicable. No confundir con cortes de construcción [S4–S5]. |
| Impacto durante la obra | Cuándo y cómo intervenir una vía manteniendo conectividad y condiciones de circulación. | Mejor unidad de trabajo para un agente y una demo pequeña. Es el foco elegido. |

Maximizar autos por hora no es un objetivo suficiente. Debe definirse qué restricciones protegen peatones, transporte público, acceso a emergencias y trabajadores. Un escenario de menor demora vehicular puede ser inaceptable por otro motivo. La comparación se hace primero entre alternativas que cumplen las restricciones representadas; lo que no está modelado requiere revisión profesional.

## 2. Dolores de Chile y relación con CChC 2026–2027

**Caso público concreto.** En julio de 2026, el MOP anunció una fase del recambio del puente Lo Saldes hasta enero de 2027, con reducción de pistas en un sector de más de 50.000 vehículos diarios. La misma publicación advirtió congestión por intervenciones simultáneas cercanas [S1]. Esto respalda la relevancia de revisar efectos conjuntos; no demuestra un error de coordinación ni un costo atribuible a una empresa.

**Brecha de infraestructura.** El informe CChC Infraestructura para el Desarrollo Sostenible 2026–2035 aborda vialidad urbana y movilidad interurbana como ámbitos estratégicos [S2]. La propuesta ayuda a ejecutar y coordinar intervenciones; no resuelve por sí sola la brecha de inversión. Las perspectivas de recuperación para 2027 informadas por la CChC, recogidas por la CCS en noviembre, son un contexto de actividad esperada, no una garantía de demanda por software [S3].

**Coordinación y calidad de datos.** La actualización 2026 de Inversión en Ciudades, de Corporación Ciudades y CChC, señala dificultades de materialización y falta de actualización de estados de proyectos [S15]. Esa plataforma es un antecedente de planificación territorial basada en evidencia. Sus registros de cartera no equivalen a un calendario operativo de cierres por pista y hora.

**Seguridad.** El Manual de Señalización de Tránsito, capítulo 5, aborda señalización y medidas para trabajos que obstruyen parcial o totalmente la vía [S6]. Por eso la propuesta debe integrar revisión de restricciones, no reducir todo a velocidad media. El agente no puede certificar que un trazado temporal es seguro mediante una animación.

**Marco de movilidad en revisión.** La Subsecretaría de Transportes sometió modificaciones del DS 30 a consulta entre junio y julio de 2026, incluyendo predictibilidad y procedimientos [S5]. Una consulta no acredita entrada en vigor. No se usan sus propuestas como reglas vigentes para 2027.

**Lectura de las entrevistas adjuntas.** Las notas de Javier Troncoso y los informes de validación respaldan fragmentación entre actores, cambios de planificación y necesidad de datos operacionales. No contienen una validación específica de coordinación vial, aforos, modelación ni disposición de pago. Son contexto de diseño, no evidencia directa del dolor vial.

## 3. Estado del arte comercial

| Solución real | Capacidad comprobada en documentación pública | Consecuencia para la propuesta |
|---|---|---|
| **PTV Visum** [S7] | Planificación de transporte y redes. | Descartar «nuevo planificador integral» como diferencia. |
| **PTV Vissim** [S8] | Microsimulación, impacto y comparación de estrategias. | El motor de comparación ya existe; no atribuir la simulación al LLM. |
| **Aimsun / Aimsun Live** [S9] | Simulación y apoyo predictivo; scripting/API para automatizar operaciones. Hay distribuidor oficial en Chile. | Competidor técnico e integración potencial. No basta añadir una interfaz conversacional. |
| **Causeway one.network** [S10] | Coordinación de obras, desvíos, comunicación y detección automática de conflictos. | Es el competidor funcional más cercano. La detección de superposición no es una innovación inédita. |
| **Invarion RapidPlan / RapidPath** [S11] | Planes de control de tránsito y análisis de maniobras de vehículos. | Dibujar conos, planos o rutas tampoco basta como propuesta diferencial. |
| **Waze for Cities** [S12] | Publicación/intercambio de cierres e incidentes mediante herramientas y feeds para socios. | Es una posible salida de información, no acceso garantizado para la demo ni sustituto de un estudio. |
| **AyP, Ambitrans, ITransporte y Bimodal, Chile** [S13] | Oferta de estudios, modelación, desvíos e ingeniería de transporte. | Existe servicio vendido localmente y conocimiento profesional. Pueden ser usuarios, socios o sustitutos; no asumir que trabajan solo manualmente. |
| **Eclipse SUMO** [S14] | Simulación abierta con red, demanda, rutas y herramientas de automatización. | Motor viable para un prototipo; no aporta por sí mismo datos calibrados. |

La ficha de contratación pública británica de one.network confirma oferta de coordinación y conflictos [S10]. Su disponibilidad en otro país no prueba localización normativa, soporte, presencia comercial o ausencia en Chile. No se verificaron contratos chilenos de esa plataforma, precios comparables ni funciones internas fuera de lo publicado.

**Hipótesis de diferenciación por validar:** convertir un cambio recibido por documento o mensaje en un expediente de alternativas para el proceso de una consultora chilena: antecedentes trazables, conflicto con intervenciones conocidas, ejecución de controles y actualización del paquete para revisión. La ventaja tendría que ser tiempo o errores evitados sobre el flujo vigente. «Está en español», «tiene IA» y «no encontramos otro igual» no son defensas suficientes.

## 4. Estado del arte de agentes y simulación

Ya hay antecedentes de lenguaje natural → herramientas → simulación → análisis:

- **ChatSUMO, prepublicación de 2024** [S16]: genera escenarios y opera herramientas SUMO a partir de solicitudes. Demuestra que la idea general de conversar con un simulador tiene antecedentes. No se extrapola su cifra de exactitud a predicción de tránsito chileno.
- **AgentSUMO, prepublicación de 2025** [S17]: propone planificación interactiva de escenarios. La ficha consultada lo identifica como enviado a revista, en revisión; no se presenta como producto comercial validado en Chile.
- **SimTIO, prepublicación de septiembre de 2026** [S18]: selecciona intervenciones con restricciones y retroalimentación de SUMO. Su resumen informa experimentos con demanda sintética en redes estadounidenses y señala que algunas diferencias frente a baselines no fueron estadísticamente significativas. No acredita superioridad universal de agentes sobre heurísticas.

La lección técnica es limitar el agente a parámetros y herramientas permitidos, medir los resultados de cada combinación y conservar la alternativa de no intervenir. No hay justificación para construir una arquitectura compleja de muchos agentes durante la hackathon solo porque aparece en artículos. Un orquestador con herramientas y estado persistente basta para el alcance propuesto.

## 5. Qué datos permiten afirmar qué cosas

| Dato | Acceso realista | Qué falta |
|---|---|---|
| Red vial y sentidos | Geometría pública con licencia o red sintética. | Verificar giros, restricciones, pistas, accesibilidad y vigencia. |
| Etapas, ocupación y ventanas | Contratista/consultora; sintético para demo. | Fechas y tramos precisos, versión y responsable. |
| Otras obras y eventos | Expedientes/comunicaciones autorizadas o carga manual. | No se verificó una API pública chilena completa y actualizada de intervenciones. |
| Demanda, giros, buses y peatones | Aforos y estudios del proyecto; sintético para demo. | Un mapa o tráfico visual no entrega una matriz origen–destino calibrada. |
| Planes y autorizaciones | Documentos del proyecto. | Autoridad, alcance, vigencia y condiciones por expediente. |
| Salidas de modelos | Simulador o exportados autorizados. | Versiones, semillas, horizonte, parámetros y calibración. |

SECTRA documenta demanda y calibración como partes de la modelación [S19]. Para IMIV, la normativa consultada exige condiciones sobre metodología y herramienta [S20]; no se verificó habilitación de SUMO para ese uso. Se propone SUMO para demostración exploratoria, sin afirmar validez administrativa.

El agente puede comprobar una contradicción entre cierres conocidos aun sin microsimular. Para cuantificar demoras reales necesita un modelo calibrado. La ausencia de una obra en el inventario solo significa que no está registrada; no que no exista.

## 6. Evaluación independiente y decisión

| Dimensión | Resultado actual | Qué cambia la evaluación |
|---|---|---|
| Problema real | Respaldado por caso MOP y procesos técnicos existentes. | Dos casos recientes con responsables y antecedentes. |
| Usuario y comprador | Hipótesis: consultora o contratista con intervenciones recurrentes. | Acceso a usuario que prepara/revisa el paquete y patrocinador de un piloto. |
| Diferenciación | Parcial; fuerte solapamiento con one.network y automatización de simuladores. | Mostrar una tarea local costosa que la herramienta vigente no cubra bien. |
| Datos | Riesgo principal. | Inventario suficiente y política explícita de cobertura. |
| Demo en 40 h | Viable con red pequeña, reglas y escenarios sintéticos. | Primera ejecución reproducible antes de ampliar interfaz o simulación. |
| Piloto | Pendiente. | Proyecto acotado, especialista y datos autorizados. |

**Se sostiene como propuesta independiente para explorar. No está validada como negocio ni como solución superior.** La versión útil para la hackathon es revisión y comparación de una ventana de intervención, con mapa e historial. Si solo se consigue una animación sin datos y sin una decisión verificable, conviene descartarla.

## Fuentes y nivel de evidencia

Consulta: 18/12/2026. Fuentes oficiales respaldan procesos y casos; documentación comercial respalda capacidades anunciadas, no eficacia independiente. Las referencias a páginas inaccesibles se indican y no se usan para afirmar detalles no recuperados.

| Ref. | Fuente | Alcance |
|---|---|---|
| S1 | [MOP, recambio puente Lo Saldes](https://www.mop.gob.cl/mop-inicia-recambio-de-superestructura-del-puente-lo-saldes-obra-clave-para-la-conectividad-del-sector-oriente-de-santiago/) | Caso oficial de fases, reducción de pistas y simultaneidad. |
| S2 | [CChC, IDS 2026–2035](https://cchc.cl/ids2026) y [presentación institucional del informe](https://semanadelaconstruccion.cl/noticias/entrega-de-informe-sobre-brechas-en-infraestructura-y-propuestas-para-reactivar-el-crecimiento-marcan-segunda-jornada-de-semana-de-la-construccion-2026) | Prioridades de infraestructura; no tamaño del mercado de software. |
| S3 | [CCS, perspectivas gremiales para 2027, 17/11/2026](https://www.ccs.cl/2026/11/17/gremios-anticipan-recuperacion-desigual-2027-mejores-perspectivas-inversion-desafios-empleo/) | Proyección CChC, no actividad ya materializada. |
| S4 | [ChileAtiende, uso/cierre/intervención de calzada](https://www.chileatiende.gob.cl/fichas/56092-uso-cierre-o-intervencion-de-calzada-por-obras) y [SEIM](https://www.chileatiende.gob.cl/fichas/100450/1/pdf) | Existencia de procedimientos distintos; la ficha de calzadas se recuperó parcialmente en búsqueda, no en apertura completa. Confirmar requisitos actuales por expediente. |
| S5 | [Subtrans, consulta de modificación DS 30 en 2026](https://www.subtrans.gob.cl/participacion-ciudadana/modificacion2026-ds30de2017/) | Consulta y objetivos; no promulgación acreditada. |
| S6 | [Conaset, Manual de Señalización](https://www.conaset.cl/manualsenalizacion/default.html) | Señalización y medidas en trabajos en la vía, capítulo 5. |
| S7 | [PTV Visum](https://www.ptvgroup.com/en/products/ptv-visum) | Oferta comercial de planificación de transporte. |
| S8 | [PTV Vissim, optimización de redes](https://www.ptvgroup.com/en/products/ptv-vissim/use-cases/traffic-network-optimization) | Simulación y evaluación de alternativas. |
| S9 | [Aimsun, distribuidores](https://www.aimsun.com/distributors/), [scripting](https://docs.aimsun.com/next/26.0.0/UsersManual/ScriptIntro.html) y [prueba de Aimsun Live](https://www.aimsun.com/latest/ai-driven-traffic-management-tool-is-being-trialled-in-preston-to-improve-bus-journeys/) | Presencia de distribuidor Chile y capacidades técnicas; el caso Live es internacional. |
| S10 | [Causeway, gestión vial](https://www.causeway.com/infrastructure/road-management) y [ficha G-Cloud](https://www.applytosupply.digitalmarketplace.service.gov.uk/g-cloud/services/737447594973796) | Competencia directa en coordinación y conflictos. |
| S11 | [Invarion](https://invarion.com/) | Planes de control y maniobras; oferta comercial. |
| S12 | [Waze, cierres](https://developers.google.com/waze/data-feed/road-closure-information) y [creación de feed](https://developers.google.com/waze/data-feed/constructing-a-partner-feed) | Integración con socios y validación; no API pública irrestricta. |
| S13 | [AyP](https://aypconsultores.cl/index.php/area-ingenieria-de-transito/), [Ambitrans](https://ambitrans.cl/), [ITransporte](https://www.itransporte.cl/area-vial/) y [Bimodal](https://www.bimodal.cl/) | Oferta de servicios local. No se auditó calidad ni cartera. |
| S14 | [SUMO, documentación](https://sumo.dlr.de/docs/) | Capacidades y licencia EPL-2.0; no se instaló. |
| S15 | [Corporación Ciudades, desafíos urbanos 2026](https://corporacionciudades.cl/dia-mundial-ciudades-desafios-urbanos-chile/) | Planificación territorial y calidad de información; no catastro operativo de cortes. |
| S16 | [ChatSUMO, 2024](https://arxiv.org/abs/2409.09040) | Resumen de prepublicación; antecedente de agente y simulador. |
| S17 | [AgentSUMO, 2025](https://arxiv.org/abs/2511.06804) | Resumen de prepublicación, en revisión según ficha. |
| S18 | [SimTIO, 2026](https://arxiv.org/abs/2609.05740) | Resumen de prepublicación, búsqueda restringida y límites estadísticos. |
| S19 | [SECTRA, guías y manuales](https://www.sectra.gob.cl/documentacion-y-herramientas/guias-y-manuales/) | Se recuperó descripción en búsqueda; apertura completa falló. Demanda y calibración. |
| S20 | [BCN, DS 30, versión consultada 7/12/2022](https://www.bcn.cl/leychile/navegar?cve=&i=&idLey=&idNorma=1131679&idVersion=2022-12-07&tipoVersion=) | Referencia metodológica con versión explícita; confirmar texto aplicable antes de implementar control normativo. |

**Fuentes internas:** [13 · Priorización, BIM y nuevas oportunidades](13-priorizacion-bim-y-nuevas-oportunidades.md), [01 · Bases](01-bases-y-estrategia.md), CONTEXT.md, notas del arquitecto y PDF de entrevistas aportados por el equipo. Las bases oficiales locales v4 prevalecen sobre los resúmenes. No se agregan nuevos testimonios ni se declara una decisión de track del equipo.
