# 08 · Validación de Garantía Viva (nombre propuesto)

**Documento de trabajo · 15 de diciembre de 2026**

> **Sobre los nombres:** "Garantía Viva" y los demás nombres de ideas de esta carpeta son **nombres propuestos por el equipo**, no productos que existan. Los nombres de empresas, bancos y organismos (ConstruIT, Komgo, MOP, etc.) sí son reales.

## La pregunta

¿El problema que resuelve Garantía Viva (nombre propuesto) funciona así en la realidad? ¿Alguien ya lo resuelve?

**Respuesta corta:** la regla de fondo existe y está escrita en la ley: en obras públicas del MOP, si se alarga el plazo del contrato, hay que alargar las garantías. Pero **avisar vencimientos ya lo hacen varios programas chilenos**. La idea solo tiene espacio si el agente hace algo que ellos no hacen: leer el cambio de contrato, calcular qué garantía hay que ajustar y **revisar que el documento que emite el banco esté correcto**. También hay que definir de qué lado trabaja el agente, porque la propuesta original no lo dice.

**Qué tan seguro es esto:** se basa en normas públicas y páginas de productos. **No hemos entrevistado a nadie de finanzas de una constructora.** Todo lo marcado como *hipótesis* se confirma o se descarta con los mentores.

## 1. Cómo dice la propuesta que funciona

Según [04 · Propuestas finalistas](04-propuestas-finalistas.md):

1. Se carga una modificación de contrato que mueve el término del 30 de junio al 30 de septiembre de 2027.
2. El agente detecta una garantía cuyo vencimiento queda corto según una cláusula de ejemplo, cita la cláusula y calcula la fecha nueva con reglas.
3. Prepara una solicitud, la envía "al responsable de prueba" y recibe una respuesta incompleta.
4. Pide una corrección y deja el expediente listo para revisión humana.
5. Dueño: "Finanzas o administración de contratos".

## 2. Qué se sostiene

| Afirmación | Evidencia | Qué tan sólida |
|---|---|---|
| Si se alarga el plazo de un contrato, hay que alargar las garantías. | DS 75 del MOP, artículo 96: si hay aumento de plazo, se extiende la vigencia de las garantías para que todas venzan el mismo día. | Alta para obras públicas del MOP. En contratos privados depende de lo que diga cada contrato. |
| Si hay aumento de obras, se exige una garantía adicional. | El Manual de Contratos del MOP dice que la garantía por aumentos de obra se rige por el artículo 96, con monto y vigencia igual a la de fiel cumplimiento. | Alta para el MOP. |
| Si el contratista no renueva a tiempo, el mandante cobra la garantía. | Protocolo del MINVU: se avisa al contratista para que renueve; si no entrega la renovación al menos una semana antes del vencimiento, se inician los trámites para cobrarla. | Alta para el MINVU. Muestra que el riesgo es real y caro para el contratista. |
| El aviso de cobro al banco debe hacerse antes del vencimiento. | Norma 890-3 de la antigua SBIF (hoy CMF). | Alta. Explica por qué una fecha mal puesta es grave. |
| Las garantías inmovilizan plata o línea de crédito. | Finservice y Banco de Chile: la boleta usa la línea de crédito de la empresa o exige depositar el monto completo. | Media: fuentes comerciales, pero coherentes entre sí. |
| Las grandes constructoras tienen sistemas propios para esto. | PC Ingeniería publica un sistema a medida para controlar boletas de garantía de las empresas de Icafal. | Media: muestra que el problema existe y que se resuelve con desarrollo propio. |

## 3. Qué probablemente no funciona así (hipótesis)

| Supuesto o vacío de la propuesta | Lo más probable en la realidad | Por qué importa |
|---|---|---|
| El valor está en avisar que una garantía queda corta. | Avisar vencimientos ya lo hacen ConstruIT, Control ObraX, OneMake y otros (ver sección 4). | Si la demo es un "calendario con alertas", el jurado dirá que ya existe. |
| No dice de qué lado trabaja el agente ("Finanzas o administración de contratos"). | Hay dos lados con dolores distintos. **Contratista** (la constructora): si no renueva, le cobran la garantía y pierde mucha plata. **Mandante** (quien encarga la obra): si no revisa, queda sin protección. | Los socios de la CChC son en su mayoría constructoras: el lado natural es el contratista. |
| La solicitud se envía "al responsable de prueba". | En la realidad, la constructora le pide al **banco** (boleta) o a la **aseguradora** (póliza) que emita o prorrogue la garantía. Pedirlo cuesta una comisión y usa línea de crédito. | El agente no puede pedirlo solo: una persona aprueba con qué banco y cuándo. |
| El riesgo está en la fecha que exige el contrato. | Hay un segundo riesgo: que el banco emita la boleta **con un error** (fecha, monto, beneficiario o texto) y nadie lo note hasta que es tarde. | Esto es lo que ningún sistema de alertas revisa, y es la mejor parte de la demo. |
| Solo hay boletas bancarias. | También se usan pólizas de seguro de garantía, que según la prensa reemplazan cada vez más a las boletas. | El agente debe tratar ambas igual. |
| El problema es frecuente. | No sabemos cuántas modificaciones de contrato hay por obra ni cuántas obligan a ajustar garantías. | Si pasa dos veces al año, es un problema menor para una constructora. Es la pregunta clave para mentores. |

## 4. Quién ya hace algo parecido

### Chile

| Empresa | Qué hace | Qué no hace (según lo publicado) | Evidencia | Fuente |
|---|---|---|---|---|
| **ConstruIT** | ERP para constructoras con un módulo de control de boletas de garantía. | No describe lectura de modificaciones de contrato ni revisión del documento emitido. | Producto real, página comercial. | [construit.cl](https://www.construit.cl/) |
| **Control ObraX** | Software de control de obras con "boletas de garantía con aviso". | Igual que arriba. | Producto real, página comercial. | [controlobrax.cl](https://controlobrax.cl/) |
| **OneMake** | Software de construcción que controla avances, retenciones y boletas de garantía. | Igual que arriba. | Blog del propio producto. | [onemake.ai](https://onemake.ai/blog/software-construccion-chile-empresas) |
| **Sistema a medida para Icafal** (PC Ingeniería) | Control de boletas de garantía de varias empresas del grupo. | No es un producto a la venta. | Caso publicado (2018). | [pcingenieria.cl](https://pcingenieria.cl/project/control-boletas-en-garantia-icafal-gestion-s-a/) |
| **Bancos** (ejemplo: Banco de Chile) | Emisión digital de boletas de garantía. | Emiten, pero no revisan si la boleta cumple el contrato. | Producto real. | [Banco de Chile](https://sitiospublicos.bancochile.cl/empresas/centro-de-ayuda/detalle/que-es-producto-boleta-garantia-con-emision-digital) |
| **Cardda** | Gastos y tarjetas corporativas. | **No gestiona garantías.** Estaba en la lista de pendientes de la investigación anterior; queda descartada como competencia. | Producto real. | [Centro de ayuda Cardda](https://intercom.help/centro-de-ayuda-cardda/es/articles/9237129-que-es-cardda) |
| **Ademis Garantías, DC Blue, Sigetec** | Estaban en la lista de pendientes de [06 · Fuentes](06-fuentes.md). | **No encontramos información pública** que confirme qué hacen. | Sin verificar. | — |

### Estados Unidos y Reino Unido

| Referente | Qué hace | Qué aprendemos | Fuente |
|---|---|---|---|
| **Expiration Reminder** | Registra cada garantía (número, tipo, monto, fechas) y avisa antes del vencimiento. | Avisar vencimientos es un producto común y barato. | [expirationreminder.com](https://www.expirationreminder.com/document-tracking/surety-performance-bonds) |
| **ConstructionOnline** | Guarda las garantías de cada proyecto y las marca como vigente, por vencer o vencida. | Igual que arriba, dentro de un software de obras. | [Ayuda ConstructionOnline](https://help.constructiononline.com/en/insurance-certificates-overview-bonds) |
| **Bond-Pro** y similares | Software para aseguradoras y corredores de garantías, con alertas de renovación. | Está hecho para quien emite la garantía, no para la constructora. | [Celent](https://celent.com/vendormatch/discovery/solutions/175911977) |
| **Bondtrack** (Reino Unido) | Software para que constructoras gestionen garantías bancarias y de seguro en muchos proyectos y países. | Es el referente más cercano. Solo encontramos su ficha en Crunchbase, sin clientes ni funciones detalladas. | [Crunchbase](https://www.crunchbase.com/organization/bondtrack-limited) |

Una comparación de software de garantías en EE. UU. menciona que **los cambios de contrato son un punto débil** de estas herramientas y requieren configuración manual ([Guideflow](https://www.guideflow.com/blog/surety-bond-software)). Es una pista a favor de nuestra diferencia, no una prueba.

### Europa

| Referente | País | Qué hace | Qué aprendemos | Fuente |
|---|---|---|---|---|
| **Komgo** | Suiza | Plataforma donde empresas grandes piden y gestionan garantías bancarias con varios bancos a la vez. Usa IA para automatizar flujos. Standard Chartered y Société Générale la usan. | Es un producto real y serio. Muestra que pedir y seguir garantías con varios bancos es un dolor reconocido. Apunta a empresas grandes y bancos, no a obras. | [Standard Chartered](https://www.sc.com/en/press-release/standard-chartered-completes-first-icc-swift-api-standards-digital-bank-guarantee-transaction-through-komgo/), [Komgo](https://komgo.io/newsroom/introducing-gtk-future-of-digital-guarantee-and-trade-finance-management) |

### Asia

| Referente | País | Qué hace | Qué aprendemos | Fuente |
|---|---|---|---|---|
| **eGuarantee@Gov** | Singapur | Plataforma del gobierno para emitir garantías bancarias en forma electrónica, usada por contratistas de obras públicas desde 2022. | Cuando la garantía es un dato y no un papel, se puede revisar en forma automática. En Chile todavía circulan muchas en PDF o papel. | [eguarantee.gov.sg](https://eguarantee.gov.sg/resources/faqs), [DBS](https://www.dbs.com.sg/corporate/solutions/trade-and-supply-chain-finance/electronic-bankers-guarantee-programme) |

### Conclusión de la competencia

- **Avisar vencimientos** está resuelto en Chile y afuera. No sirve como diferencia.
- **Pedir garantías a varios bancos** lo resuelve Komgo para empresas grandes.
- **Leer una modificación de contrato, calcular qué garantías cambian y revisar que lo emitido por el banco cumpla** no aparece en lo que revisamos. Ahí está el espacio, aunque es angosto.

## 5. Propuesta ajustada

| | Propuesta original | Propuesta ajustada |
|---|---|---|
| De qué lado trabaja | No está definido. | **Contratista** (la constructora), que es quien pierde la garantía si se equivoca. |
| Dueño | Finanzas o administración de contratos. | Jefe de finanzas (tesorería) de la constructora, con el administrador del contrato como apoyo. |
| Cuándo actúa | Al recibir una modificación de contrato. | Al recibir cualquier documento que cambie el contrato (aumento de plazo, aumento de obras, recepción) y al recibir una garantía emitida por el banco o la aseguradora. |
| Qué hace solo | Contrasta y pide corrección. | Lee el documento, calcula qué garantías cambian y para cuándo hay que entregarlas, y **revisa la garantía emitida contra lo exigido** (monto, fecha, beneficiario, texto). Si hay un error, le pide la corrección al banco. |
| Qué no hace solo | No modifica garantías reales. | No pide garantías nuevas ni prórrogas sin aprobación (cuestan comisión y usan línea de crédito). No entrega nada al mandante. |
| Qué mostramos | Un vencimiento corto. | Un vencimiento corto **y** un error del banco que nadie habría visto. |

**Extensión posible (no para la demo):** cuando llega el acta de recepción de la obra, el agente prepara la solicitud de devolución de garantías. Era la idea "Libera" (nombre propuesto) del [catálogo](03-catalogo-de-ideas.md).

## 6. Qué preguntar a los mentores

| # | Pregunta | Qué confirma o descarta |
|---|---|---|
| 1 | ¿Cuántas garantías vigentes maneja su empresa y cuántas modificaciones de contrato tienen al año? | Si el problema es frecuente. |
| 2 | ¿Les ha pasado que una garantía venza, quede corta o se la cobren? ¿Qué pasó? | Si el dolor es real y cuánto cuesta. |
| 3 | ¿Quién revisa que la boleta que emite el banco diga lo correcto? ¿Han encontrado errores? | Si la parte más diferenciadora resuelve algo. |
| 4 | ¿Usan ConstruIT, Control ObraX u otro sistema? ¿Qué hacen cuando cambia el contrato? | Si ya está resuelto en su empresa. |
| 5 | ¿Esto le importa más a la constructora o al mandante? | De qué lado debe trabajar el agente. |

**Si las respuestas 1 y 2 son "pocas veces" y "nunca nos ha pasado", la idea no se sostiene: el problema existe pero es poco frecuente. En ese caso conviene pasar a Reagenda o Antes de Tapar (nombres propuestos).**

## Fuentes

- DS 75 del MOP, Reglamento para Contratos de Obras Públicas (BCN): https://www.bcn.cl/leychile/navegar?idNorma=233103
- Manual de Contratos del MOP: https://dgop.mop.gob.cl/uploads/sites/5/2024/08/MANUAL-DE-CONTRATOS.pdf
- Protocolo MINVU de actualización y vigencia de boletas de garantía: https://proveedorestecnicos.minvu.gob.cl/wp-content/uploads/2020/04/PROTOCOLO-DE-ACTUALIZACIO%CC%81N-Y-VIGENCIA-DE-BOLETAS-DE-GARANTI%CC%81AS.pdf
- Norma 890-3 SBIF sobre boletas de garantía: https://sbif.cl/sbifweb/internet/archivos/norma_890_3.pdf
- Banco de Chile, boletas de garantía: https://sitiospublicos.bancochile.cl/empresas/financiamiento/boletas-de-garantia
- Finservice, qué es una boleta de garantía: https://www.finservice.cl/servicios/boleta-de-garantia/
- ConstruIT: https://www.construit.cl/
- Control ObraX: https://controlobrax.cl/
- OneMake: https://onemake.ai/blog/software-construccion-chile-empresas
- PC Ingeniería, control de boletas para Icafal: https://pcingenieria.cl/project/control-boletas-en-garantia-icafal-gestion-s-a/
- Cardda: https://intercom.help/centro-de-ayuda-cardda/es/articles/9237129-que-es-cardda
- Expiration Reminder: https://www.expirationreminder.com/document-tracking/surety-performance-bonds
- ConstructionOnline: https://help.constructiononline.com/en/insurance-certificates-overview-bonds
- Bond-Pro (Celent): https://celent.com/vendormatch/discovery/solutions/175911977
- Bondtrack (Crunchbase): https://www.crunchbase.com/organization/bondtrack-limited
- Guideflow, comparación de software de garantías: https://www.guideflow.com/blog/surety-bond-software
- Standard Chartered y Komgo: https://www.sc.com/en/press-release/standard-chartered-completes-first-icc-swift-api-standards-digital-bank-guarantee-transaction-through-komgo/
- Komgo, GTK: https://komgo.io/newsroom/introducing-gtk-future-of-digital-guarantee-and-trade-finance-management
- eGuarantee@Gov (Singapur): https://eguarantee.gov.sg/resources/faqs
- DBS, garantía electrónica: https://www.dbs.com.sg/corporate/solutions/trade-and-supply-chain-finance/electronic-bankers-guarantee-programme
