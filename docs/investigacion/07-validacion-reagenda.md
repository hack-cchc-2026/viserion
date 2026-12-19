# 07 · Validación de Reagenda (nombre propuesto)

**Documento de trabajo · 15 de diciembre de 2026**

> **Sobre los nombres:** "Reagenda", "Garantía Viva", "Antes de Tapar" y los demás nombres de ideas de esta carpeta son **nombres propuestos por el equipo**, no productos que existan. Los nombres de empresas (BorK, iConstruye, project44, etc.) sí son reales.

## La pregunta

¿El problema que resuelve Reagenda (nombre propuesto) funciona así en una obra real? ¿Alguien ya lo resuelve?

**Respuesta corta:** el problema existe, pero la demo descrita en [04 · Propuestas finalistas](04-propuestas-finalistas.md) supone cosas que probablemente no pasan así en obra. Hay que ajustar la idea antes de llevarla a los mentores.

**Qué tan seguro es esto:** se basa en fuentes públicas y en cómo suele operar una obra en Chile. **No hemos entrevistado a nadie de una constructora.** Todo lo marcado como *hipótesis* se confirma o se descarta con los mentores.

## 1. Cómo dice la propuesta que funciona

1. Un proveedor avisa por correo que las 120 planchas llegarán tres días tarde.
2. El agente vincula el aviso con la orden de compra y con la actividad afectada (una cuadrilla de 12 personas).
3. Pide alternativas a otros proveedores.
4. Compara respuestas y recomienda comprarle a otro proveedor por $180.000 extra, en vez de perder un día de cuadrilla ($720.000).
5. Una persona aprueba o rechaza.

## 2. Qué se sostiene

| Afirmación | Evidencia | Qué tan sólida |
|---|---|---|
| La falta de materiales es una causa típica de que no se cumpla el plan semanal. | Tesis de la U. de Chile sobre Last Planner en edificación: el cumplimiento bajó por problemas de subcontratos, entre ellos falta de materiales. Scielo lista materiales entre las restricciones típicas. | Media: fuentes chilenas, pero de 2011-2012. No hay un porcentaje nacional reciente. |
| Una cuadrilla parada por falta de material cuesta plata y se puede reclamar. | Fallo contra Easy: el atraso en la entrega de materiales generó pérdida de mano de obra que debía resarcirse. | Media: es un caso, no una estadística. |
| Nadie en Chile conecta la orden de compra con la actividad y la cuadrilla afectada. | Ni BorK ni iConstruye lo describen en sus páginas públicas (ver sección 4). | Media: revisamos páginas de marketing, no los productos por dentro. |

## 3. Qué probablemente no funciona así (hipótesis)

| Supuesto de la propuesta | Lo más probable en una obra real | Por qué importa |
|---|---|---|
| El proveedor avisa del atraso por correo. | Muchas veces no avisa: el atraso se nota cuando el camión no llega. | Si el agente espera un aviso, llega tarde. Tiene que preguntar antes. |
| La solución es comprarle a otro proveedor pagando más. | Lo primero que hace el jefe de terreno es mover la cuadrilla a otro frente de trabajo. Cambiar de proveedor puede requerir aprobar un material equivalente según las especificaciones técnicas. | La recomendación central de la demo no es la que tomaría una persona real. |
| La constructora pierde $720.000 por día de cuadrilla parada. | Si la cuadrilla es de un subcontratista pagado por avance, ese costo lo pierde primero el subcontratista. La constructora pierde plazo. | Cambia a quién le duele y cómo se cuenta el impacto en el pitch. |
| El valor está en gestionar el atraso con el proveedor. | BorK ya pregunta al proveedor, registra la respuesta y escala al comprador (ver sección 4). | Si nos quedamos ahí, competimos con un producto chileno que ya existe. |

## 4. Quién ya hace algo parecido

### Chile

| Empresa | Qué hace | Qué no hace | Fuente |
|---|---|---|---|
| **BorK** | Sigue cada orden de compra hasta la recepción, avisa antes del vencimiento, pregunta al proveedor por correo, WhatsApp y voz, y escala al comprador con el contexto. | No es específico de construcción (sus clientes son de minería, energía, banca y retail). No vincula la orden con la planificación de obra. No busca proveedores alternativos. | [bork.cl](https://bork.cl/ordenes-de-compra-ia/) |
| **iConstruye** | Plataforma de compras más usada por constructoras chilenas: cotizaciones, órdenes, recepción en bodega y comparación de tiempos de despacho. | Sus alertas públicas son por precios, no por atrasos. No describe vínculo con actividades de obra. | [Folleto Gestión de Compras](https://info.iconstruye.com/hubfs/Brochure-ICONSTRUYE-Gestion-de-Compras.pdf) |

### Estados Unidos

| Referente | Qué hace | Qué aprendemos | Fuente |
|---|---|---|---|
| **project44** | Agente de IA que detecta contenedores retrasados y busca reprogramación sola. | La idea original de Reagenda: gestionar el imprevisto, no solo avisar. Es logística marítima, no obra. | [project44](https://www.project44.com/press-releases/project44-launches-ai-ocean-exceptions-agent-to-autonomously-resolve-rolled-container-disruptions/) |
| **delegAIte** (ficha de agente) | Vincula cada orden con su actividad del cronograma y fecha de necesidad, detecta atrasos y sugiere proveedor alternativo o sustitución. | Es casi exactamente Reagenda. Pero es una ficha en una tienda de agentes, sin clientes ni casos visibles. Valida la idea, no prueba que se use. | [delegaite.co](https://www.delegaite.co/store/building-material-delivery-tracking-agent) |
| **Piloto en GitHub** (construction-delay-ai-workflows) | Lee correos de atraso, vincula material con actividad, recalcula el cronograma y propone hasta 3 opciones de recuperación (adelantar, acortar o reordenar actividades). Redacta correos pero no los envía; un planificador decide. | Muestra que la recuperación más realista es **reordenar el trabajo**, no cambiar de proveedor. Es un piloto personal, sin usuarios. | [GitHub](https://github.com/MilesWeberman/construction-delay-ai-workflows) |

### Europa

| Referente | País | Qué hace | Qué aprendemos | Fuente |
|---|---|---|---|---|
| **Schüttflix** | Alemania | Plataforma para pedir áridos (arena, grava) a obra con logística incluida. Levantó 45 millones de euros; la constructora Goldbeck es socia. | Hay mercado para ordenar la entrega de materiales a obra. No encontramos que vincule entregas con el cronograma. | [Logistik Heute](https://logistik-heute.de/news/baulogistik-schuettflix-erhaelt-45-millionen-euro-frisches-kapital-40917.html) |
| **Comstruct** | Alemania | Automatiza pedidos, recepciones y facturas (según la investigación previa). | No se revalidó en esta revisión. | [06 · Fuentes](06-fuentes.md) |

### Asia

| Referente | País | Qué hace | Qué aprendemos | Fuente |
|---|---|---|---|---|
| **Aespada** | Singapur | Agenda entregas a obra por bloques horarios y sigue los camiones en tiempo real. Apoyado por la autoridad de construcción (BCA). | El dolor de "no sé cuándo llega el material" es reconocido por un gobierno. La información encontrada es de 2020-2022. | [BCA](https://www1.bca.gov.sg/resources/past-articles/creating-smart-logistics-solutions-to-improve-efficiency-for-construction-companies/) |

### Conclusión de la competencia

- **Seguir órdenes y preguntar al proveedor** ya está resuelto (BorK en Chile).
- **Vincular la orden con la actividad de obra** existe afuera como ficha o piloto, pero no encontramos un producto usado en Chile que lo haga.
- **La recuperación que proponen los referentes más cercanos es reordenar el trabajo**, no cambiar de proveedor.

## 5. Propuesta ajustada

Mismo problema, distinto momento y distinta acción:

| | Propuesta original | Propuesta ajustada |
|---|---|---|
| Cuándo actúa | Cuando llega un aviso de atraso. | Todos los días revisa las actividades de las próximas 2 semanas y qué materiales necesita cada una. |
| Qué hace solo | Pide alternativas a otros proveedores. | Pide al proveedor que confirme la fecha de cada orden crítica. Si no responde o la fecha no alcanza, marca la actividad en riesgo. |
| Qué propone | Comprar a otro proveedor. | 1° mover la cuadrilla a otro frente que sí tenga material. 2° si no hay otro frente, proveedor alternativo con material equivalente ya aprobado. |
| Dueño | Encargado de compras. | Jefe de terreno, con compras como apoyo. |
| Hasta dónde llega solo | Recomienda. | Pregunta y alerta solo. Mover cuadrillas o comprar lo decide una persona. |

**Con quién compite después del ajuste:** BorK cubre la parte de preguntar al proveedor; el valor nuestro es el cruce con la planificación y la propuesta de reordenar cuadrillas. Se acerca a la idea "Agente de restricciones de la reunión semanal" de la primera ronda ([IDEAS.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/IDEAS.md)), acotada a materiales.

## 6. Qué preguntar a los mentores

| # | Pregunta | Qué confirma o descarta |
|---|---|---|
| 1 | Cuando no llega un material, ¿qué hacen primero: mover la cuadrilla o buscar otro proveedor? | Si la acción principal del agente es la correcta. |
| 2 | ¿Quién paga la cuadrilla parada: la constructora o el subcontratista? | A quién le duele y cómo contar el impacto. |
| 3 | ¿El proveedor avisa de los atrasos o se enteran cuando no llega? | Si el agente debe esperar el aviso o preguntar antes. |
| 4 | ¿Alguien revisa contra la planificación si el material va a llegar a tiempo? ¿Con qué herramienta? | Si el cruce con la planificación sigue siendo manual. |
| 5 | ¿Usan BorK, iConstruye u otra herramienta para seguir órdenes? | Si ya está resuelto en su empresa. |

**Si las respuestas 1 y 4 son "buscamos otro proveedor" y "ya lo hace un sistema", la idea no se sostiene y conviene pasar a Garantía Viva o Antes de Tapar (nombres propuestos).**

## Fuentes

- BorK, órdenes de compra con IA: https://bork.cl/ordenes-de-compra-ia/
- iConstruye, folleto de Gestión de Compras: https://info.iconstruye.com/hubfs/Brochure-ICONSTRUYE-Gestion-de-Compras.pdf
- Tesis U. de Chile, Last Planner en edificación (2012): https://www.bimforum.cl/wp-content/uploads/2017/12/Gonzalez_Andrea2012.pdf
- Scielo, Last Planner en subcontrato (2011): https://www.scielo.cl/scielo.php?script=sci_arttext&pid=S0718-915X2011000100005
- CFO Austral, cómo se calcula el cumplimiento del plan semanal: https://www.cfoaustral.cl/recursos/ppc-last-planner-system/
- Fallo contra Easy por atraso de materiales: https://www.diarioconstitucional.cl/2021/11/02/el-atraso-en-la-entrega-de-materiales-incremento-el-costo-de-las-obras-que-realizaba-la-actora-demanda-de-indemnizacion-de-perjuicios-e-incumplimiento-de-contrato-contra-easy-es-acogida/
- project44: https://www.project44.com/press-releases/project44-launches-ai-ocean-exceptions-agent-to-autonomously-resolve-rolled-container-disruptions/
- delegAIte, agente de seguimiento de materiales: https://www.delegaite.co/store/building-material-delivery-tracking-agent
- Piloto construction-delay-ai-workflows: https://github.com/MilesWeberman/construction-delay-ai-workflows
- Schüttflix: https://logistik-heute.de/news/baulogistik-schuettflix-erhaelt-45-millionen-euro-frisches-kapital-40917.html
- Aespada (BCA Singapur): https://www1.bca.gov.sg/resources/past-articles/creating-smart-logistics-solutions-to-improve-efficiency-for-construction-companies/
