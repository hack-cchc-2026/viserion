# 14 · Mentoría de Reagenda y lectura de una EETT real

**18 de diciembre de 2026.** Contrasta lo que dijo un mentor en la revisión de Reagenda (nombre propuesto) con la [propuesta actual](propuestas/reagenda.md), y revisa una especificación técnica (EETT) real para ver si sirve como fuente de datos del agente.

## Resumen

**La idea se sostiene y sale más fuerte.** Dos supuestos se confirman: el agente debe conocer qué sabe hacer cada cuadrilla, y una alternativa de proveedor o material necesita aprobación. Hay dos correcciones de fondo:

1. **Que una orden de compra llegue en partes es normal.** Se emite completa y se despacha por partes según avance. El problema no es la entrega parcial en sí: es **un despacho que no cubre lo que el plan necesita en la fecha**.
2. **Muchas compras las hace el subcontratista, no la constructora.** El agente tiene que saber quién compra cada material para saber a quién preguntar.

Y aparece una oportunidad: **la EETT dice qué materiales usa cada partida, de qué marca y proveedor, y con qué reglas.** En la EETT revisada hay una regla que cambia la respuesta del agente ante una entrega parcial de cerámica (ver abajo).

## Fuentes y solidez

| Fuente | Qué es | Solidez |
|---|---|---|
| Mentoría | Revisión de la idea con un mentor que trabaja como proveedor del sector. Notas del equipo, no grabación. | Testimonio de una persona, desde el lado del proveedor. Útil para orientar, no prueba frecuencia ni que alguien pague. |
| EETT real | Especificaciones técnicas de un condominio habitacional de dos tipos de casa (abril 2024, 28 páginas), entregada por el equipo. | Un solo documento, de casas y no de edificio. **No se versiona en el repo ni se usa en la demo:** es material de un proyecto real con nombres de personas y empresas. Sirve como modelo para armar una EETT sintética. |
| Propuesta y validaciones previas | [Reagenda](propuestas/reagenda.md), [07](07-validacion-reagenda.md), [10](10-entrevista-y-validacion-de-campo.md), [13](13-priorizacion-bim-y-nuevas-oportunidades.md). | Ver cada documento. |

## Contraste punto por punto

| Lo que dijo el mentor | Lo que hoy dice Reagenda | Veredicto | Qué cambiar |
|---|---|---|---|
| Una cuadrilla de tabiques no necesariamente sabe instalar cielos, ventanas o sanitarios. | Solo propone frentes de la misma especialidad, con la especialidad de cada cuadrilla en el mapa de datos. | **Confirma.** Es justo la corrección que ya hicimos al cambiar el caso de cielos por muros. | Nada. Usarlo en el pitch como respaldo de un experto. |
| Las constructoras subcontratan casi todo; cada subcontratista maneja sus propias órdenes de compra. | Asume que la orden de compra es de la constructora (OC-1043, compras de la constructora). | **Corrige.** Si el material lo compra el subcontratista, la constructora no ve la orden y el agente no sabe a quién preguntar. | Agregar a cada material **quién lo compra** (constructora o subcontratista). Si lo compra el subcontratista, el agente le pregunta a él. En la demo basta un material comprado por la constructora y mencionar el otro caso. |
| Las órdenes se emiten completas pero se despachan por partes según avance. | El caso habla de "entrega parcial: 70 de 120" como si fuera la falla. | **Corrige el planteamiento, no la idea.** La falla real es que un despacho no cubra lo que el plan necesita en esa fecha. | Hablar de **despachos programados** (fecha y cantidad) contra la necesidad del plan. El caso queda igual con otra frase: "el despacho del jueves trae 70 y el plan necesita 120". El mapa de datos ya trae OC, línea y despachos. |
| La EETT es la hoja de vida de la obra: materiales, sistemas constructivos y cantidades. Si el agente la lee, puede anticipar todos los materiales. | El mapa de datos pide un "catálogo técnico y equivalencias" sacado de especificaciones, sin decir cómo. | **Oportunidad.** Leer la EETT es un uso claro de la IA: es un documento largo, en texto libre y distinto en cada obra. | Agregar la EETT como fuente: la IA extrae por partida el material, la marca o código, el proveedor y las reglas. Una persona revisa la extracción una vez por obra. Ver la sección de la EETT. |
| El BIM tiene cantidades teóricas y el consumo real es distinto; el agente podría detectar desviaciones de consumo. | No está en el alcance. | **Fuera de la demo.** Es otro problema (control de consumo) y necesita datos de bodega reales. | Mencionarlo en el pitch como siguiente paso, no construirlo. |
| La postventa es un gran dolor; se reduce respetando la EETT y los sistemas constructivos. | Reagenda no toca postventa. | **Apoya a Antes de Tapar** más que a Reagenda. En Reagenda, refuerza que el agente nunca proponga cambiar material sin aprobación. | Nada en Reagenda. Anotarlo en [Antes de Tapar](propuestas/antes-de-tapar.md) como evidencia. |
| Foco en constructoras de vivienda (inmobiliario), no en minería ni obra pública. Las obras remotas compran todo por adelantado; las urbanas, de a poco. | Ejemplo de edificio residencial, sin segmento declarado. | **Confirma y acota.** Donde se compra de a poco es donde más importan los despachos. | Declarar el segmento: **constructoras de vivienda en obra urbana**. |
| Contactar al proveedor por correo, WhatsApp o llamada. | Telegram en la demo, y WhatsApp o correo en una empresa. | **Confirma.** | Nada. |
| Stack: TypeScript, monorepo, SQLite con Docker Compose, sin separar backend y frontend. | Monorepo con Next.js (frontend y backend juntos), TypeScript y SQLite. | **Calza.** Solo una diferencia: SQLite es un archivo y no necesita Docker. | Usar Docker Compose solo si el equipo lo quiere para levantar todo igual en cada computador. |

## Qué trae una EETT real (y qué no)

Revisión de la EETT entregada. Las páginas son las del PDF.

**Trae:**

- **Material por partida, con marca, código y quién lo distribuye.** Por ejemplo, el porcelanato del piso (formato 60×120, con código de producto y distribuidor, p. 8), el piso vinílico (p. 9), las melaminas de los muebles (pp. 10–11) y los artefactos sanitarios con su código (pp. 14–20). Con esto el agente sabe qué material necesita cada actividad y a quién comprarlo.
- **Sistema constructivo de cada elemento.** Los tabiques son de panel SIP con volcanita, y volcanita RH en zonas húmedas (pp. 3–4). Esto sirve para saber qué especialidad ejecuta cada cosa.
- **Reglas que afectan las entregas.** La más útil para Reagenda está en p. 6: *"Los despachos a obra deben ser por partidas completas para evitar la diferencia de calibre y color entre ellas."* También pide un mínimo de 5% de cerámica de reposición de cada tipo.
- **Aprobaciones que funcionan como restricciones.** Muchas partidas requieren aprobar una muestra o pedir visto bueno antes de seguir: el guardapolvo (p. 8), las puertas y barnices (pp. 12–13), los colores (p. 5) y el visto bueno antes de forrar los cielos (p. 7). Las alternativas a lo especificado se presentan a los propietarios y a arquitectura (p. 4).

**No trae:**

- **Cantidades.** Esta EETT no tiene cubicaciones; remite a planos. Las cantidades salen del presupuesto, de los planos o del modelo BIM. El mentor dijo que la EETT trae cubicaciones; en esta no están.
- **Fechas, órdenes de compra ni cuadrillas.** Eso sigue viniendo del plan, de compras y de terreno.

### La EETT no está sola: los documentos del proyecto se complementan

Cuando el mentor dice "la EETT", en la práctica se refiere a todo lo que define qué lleva la obra. Cada documento aporta algo distinto y ninguno trae todo (ver también [13](13-priorizacion-bim-y-nuevas-oportunidades.md#cómo-usar-bim-sin-prometer-certeza-absoluta)):

| Documento | Qué le da al agente | Qué no le da |
|---|---|---|
| EETT (texto) | Material, marca, proveedor y reglas de cada partida (despacho por partida completa, aprobaciones, reposición). | Cantidades ni ubicación exacta. |
| Modelo BIM (IFC) | Qué elementos hay, dónde (nivel y recinto) y cantidades teóricas. | Marca, proveedor ni reglas de despacho; además, puede no estar al día con la obra. |
| Planos | Ubicación y detalles constructivos. | Viene en dibujo: es difícil de leer de forma automática. |
| Presupuesto o cubicación | Cantidades por partida, ya acordadas. | Fechas y reglas. |
| Fichas técnicas del proveedor | Formato, unidad de venta y equivalencias. | Qué se usa en qué parte de la obra. |

**Propuesta:** tratarlos como una sola capa, "qué lleva la obra", que el agente consulta. Cada documento aporta lo que mejor sabe, y si dos documentos se contradicen, el agente muestra ambas versiones y pregunta (regla que ya está en la propuesta). **En la demo basta una EETT sintética y una cubicación en CSV.** BIM se mantiene opcional, como ya define [13](13-priorizacion-bim-y-nuevas-oportunidades.md): solo si el resto funciona, para ubicar frentes o mostrar cantidades.

### Por qué importa la regla de p. 6

Hoy, ante 70 de 120, Reagenda propone usar las 70 en un frente y mover la cuadrilla del otro. **Si el material fuera porcelanato, la EETT de esa obra no aceptaría instalar un despacho incompleto**, porque las partidas distintas pueden venir con otro tono o calibre. La respuesta correcta sería: no instalar por partes, pedir al proveedor la partida completa del mismo lote y adelantar otro frente.

Esto le da al agente un ejemplo claro de **leer una regla del documento de la obra y cambiar su propuesta por ella**, que es más defendible ante el jurado que un cálculo de cantidades. Para usarlo en la demo hay que cambiar el material del caso a cerámica o porcelanato, o agregar un segundo caso corto.

## Cambios recomendados a Reagenda

Ordenados de más a menos importantes. **Estado al 18 de diciembre:** aplicados en la propuesta y la página el 1, 2, 4 y 5, y el 3 en versión mínima (la EETT como fuente opcional, sin cambiar el caso). El caso de porcelanato queda pendiente hasta validar con un mentor de constructora que la regla de partida completa es común. El 6 queda solo para el pitch.

1. **Hablar de despachos, no de entregas parciales.** El disparador es que un despacho programado no cubra lo que el plan necesita en la fecha. Cambia el texto, no el diseño.
2. **Agregar quién compra cada material.** Constructora o subcontratista, para saber a quién preguntar. En la demo, un material de la constructora.
3. **Usar la EETT como fuente de reglas.** Con una EETT sintética de 2 a 3 páginas: la IA extrae material, proveedor y reglas, una persona confirma la extracción, y el motor aplica las reglas. Opción de caso: porcelanato con "despacho por partida completa".
4. **Declarar el segmento:** constructoras de vivienda en obra urbana.
5. **Alternativa de otro proveedor o material:** marcarla siempre como "requiere aprobación de arquitectura o ITO" cuando cambia lo especificado. Hoy dice "Proveedor B (ya aprobado, mismo material)"; basta con citar la EETT como el origen de esa regla.
6. **Desviación de consumo (BIM contra lo real):** solo en el pitch, como siguiente paso.

## Lo que falta confirmar

| Pregunta | Por qué importa | Cómo averiguarlo |
|---|---|---|
| ¿Qué materiales compra la constructora y cuáles el subcontratista, en tabiques y terminaciones? | Define a quién pregunta el agente y si la constructora tiene los datos. | Preguntar a un mentor de constructora (no proveedor). |
| ¿Las EETT de edificios de vivienda traen cantidades? | Si no, las cantidades vienen del presupuesto o del BIM. | Revisar otra EETT, idealmente de un edificio. |
| ¿Qué parte de las obras en Chile son de vivienda urbana, frente a minería y obra pública? | Dimensiona el segmento que recomendó el mentor. | Informes de la CChC (MACh, Informe de Inversión). Pendiente. |
| ¿Ya existe un sistema que cruce el plan con los despachos automáticamente? | Es la diferencia que defendemos. | Ya revisado en parte en [13](13-priorizacion-bim-y-nuevas-oportunidades.md) (Outbuild, Plannit, BorK). Preguntar a mentores qué usan. |
| ¿La regla de "despacho por partida completa" es común o solo de esta obra? | Si es común, el caso de porcelanato representa bien el problema. | Preguntar a un jefe de terreno o a calidad. |

## Validación de los roles en Chile

**18 de diciembre de 2026.** Contraste de los roles de Reagenda con avisos de empleo chilenos, documentación de iConstruye y normativa del MINVU. **Solidez:** media. Los avisos describen lo que piden empresas concretas, no un estándar; no encontramos un organigrama de obra oficial. Falta confirmarlo con un jefe de terreno.

| Rol en Reagenda | Qué encontramos | Veredicto | Ajuste |
|---|---|---|---|
| **Jefe de terreno** (dueño) | Hace la programación semanal, sigue a las cuadrillas, solicita materiales y coordina a los subcontratistas en plazo y secuencia [R2]. Responde ante el administrador de obra [R1, R2]. | **Válido.** Es quien decide a dónde va cada cuadrilla. | Ninguno. |
| **Administrador de obra** | Máximo responsable de la obra; el jefe de terreno actúa dentro de lo que él define [R1, R2]. | **Faltaba.** | Agregarlo como a quien se escala cuando el cambio afecta costo o plazo final, y como posible comprador del agente. No usa el agente a diario. |
| **Capataz** | Es la primera línea: une la jefatura con las cuadrillas y reporta avances y desviaciones [R1]. | **Válido.** | Nombrarlo "capataz o supervisor del subcontratista": en subcontratos la cuadrilla responde a su propia empresa. |
| **Bodeguero** | iConstruye registra la recepción de materiales por orden de compra, con un responsable por bodega [R3]. | **Válido y más importante de lo que pensábamos.** Es quien ve primero que un despacho llegó incompleto. | Que también informe recepciones, no solo stock. |
| **Compras** | En las ofertas, el jefe de terreno solicita materiales [R2]; iConstruye permite pedir desde la obra por celular [R3]. No confirmamos si compras está en la obra o en la oficina central. | **Válido, con dudas.** | Hablar de "compras o adquisiciones (a menudo en oficina central)". Confirmar con un mentor. |
| **Oficina técnica** | No encontramos una descripción pública confiable. | **Sin validar.** | Mantenerlo, pero marcado como "por confirmar". |
| **ITO y proyectista** (fuera de alcance) | La ITO representa al mandante y fiscaliza el contrato [R4]. Un informe de Contraloría observó un cambio aprobado solo por correo con la ITO, sin aprobación del proyectista ni formalización [R5]. | **Confirma** que un cambio de material no lo decide la obra. | Decir "requiere aprobación de la ITO y del proyectista, por escrito", en vez de "arquitectura o ITO". |
| **Proveedor** | Ya validado en [07](07-validacion-reagenda.md) y en la mentoría. | **Válido.** | Ninguno. |

### Fuentes de esta sección

| # | Fuente | Qué respalda |
|---|---|---|
| R1 | Avisos de capataz y administrador de obra: [Ferrovial, capataz](https://www.ferrovial.com/es/ofertas-empleo/capataz-4-es/), [Computrabajo, administrador de obra](https://cl.computrabajo.com/ofertas-de-trabajo/oferta-de-trabajo-de-administrador-de-obra-rubro-construccion-huechuraba-en-santiago-huechuraba-481D76BFF491421861373E686DCF3405) | Jerarquía y rol del capataz. Avisos individuales. |
| R2 | Avisos de jefe de terreno en Chile: [Chiletrabajos 3859225](https://www.chiletrabajos.cl/trabajo/jefe-de-terreno-constructora-3859225), [Chiletrabajos 3826889](https://www.chiletrabajos.cl/trabajo/jefe-de-construccion-senior-coordinacion-y-apoyo-a-obras-3826889), [Chiletrabajos 3845954](https://www.chiletrabajos.cl/trabajo/jefe-de-terreno-obras-retail-3845954) | Programación semanal, cuadrillas, solicitud de materiales y subcontratos. Avisos individuales. |
| R3 | [iConstruye, folleto de Gestión de Bodega](https://info.iconstruye.com/hubfs/Brochure%20-%20ICONSTRUYE%20-%20Gesti%C3%B3n%20de%20Bodega.pdf) | Recepción por OC, responsables por bodega y solicitudes desde el celular. Material comercial. |
| R4 | [MINVU, Manual de Inspección Técnica de Obras (MITO)](https://campus.minvu.cl/docs/Ficha%20de%20curso/Ficha%20de%20Curso%20Manual%20de%20inspecci%C3%B3n%20t%C3%A9cnica%20de%20obra%20%20MITO.pdf) y [Ley 20.703](https://www.bcn.cl/leychile/navegar?idNorma=1055816) | La ITO representa al mandante. El MITO estaba en actualización en 2025: verificar la versión vigente. |
| R5 | [Portal de Transparencia, respuesta a preinforme 873-2021](https://www.portaltransparencia.cl/PortalPdT/documents/10179/62801/Respuesta+preinforme+873-2021.pdf/626ca981-9502-48a5-9f90-a6b37911542b) | Un caso de cambio de material sin aprobación del proyectista. Es un caso, no una regla general. |

## Validación de las decisiones sobre cargos y roles

**18 de diciembre de 2026.** Revisión de cada decisión contra fuentes públicas. **Solidez:** media. Son leyes, dictámenes resumidos por terceros, tesis y avisos; no leímos los dictámenes completos ni somos abogados. Nada reemplaza hablar con un jefe de terreno y con un subcontratista.

| Decisión | Evidencia | Veredicto |
|---|---|---|
| El dueño del agente es el **jefe de terreno**. | Los avisos chilenos le asignan la programación semanal, el seguimiento de cuadrillas y la coordinación de subcontratos [R2]. En el sistema Last Planner, usado en Chile desde fines de los 90, el "último planificador" puede ser capataz, jefe de obra, supervisor o subcontratista [R6]. | **Se sostiene.** El nombre del cargo cambia entre empresas (jefe de terreno, jefe de obra), así que hay que preguntar "¿quién arma el plan de la semana?" y no por el cargo. |
| El aviso de cambio va al **capataz o supervisor del subcontratista**, no a los trabajadores. | Según la Dirección del Trabajo, bajo la Ley 20.123 la empresa principal no puede dar instrucciones directas ni dirigir a los trabajadores del contratista [R7, R8]. | **Se sostiene y obliga a un ajuste.** La jefa de terreno decide la secuencia de frentes, pero quien mueve a la cuadrilla es su propia empresa. El aviso debe ser una coordinación que el subcontratista confirma, no una orden. |
| El **bodeguero** se valida entre los tres primeros. | Una memoria de la U. de Chile estudió bodegas de edificios en altura en la Región Metropolitana y encontró modelos distintos: bodega en obra o centralizada [R9]. iConstruye registra recepciones por orden de compra [R3]. | **Se sostiene.** Preguntar además si la bodega es de la obra o central. |
| El **administrador de obra** entra solo para escalar y como posible comprador. | Es el máximo responsable y fija las atribuciones del jefe de terreno [R1, R2]. | **Se sostiene.** |
| **ITO y proyectista** quedan fuera del alcance. | La ITO representa al mandante [R4]; un cambio de material sin aprobación del proyectista fue observado por Contraloría [R5]. | **Se sostiene.** |

### Ajuste que sale de esta validación

**El subcontratista confirma el cambio.** Hoy el agente "avisa al capataz". Debe decir: el agente le propone el cambio al supervisor del subcontratista y espera su confirmación; si no confirma, vuelve a la jefa de terreno. Es un cambio de texto y de un botón en el chat, no de diseño. **Aplicado el 18 de diciembre** en la propuesta, la página y el diagrama. Además, refuerza la respuesta a "¿hasta dónde llega solo?": el agente nunca le da órdenes a personal de otra empresa.

### Fuentes de esta sección

| # | Fuente | Qué respalda |
|---|---|---|
| R6 | [Revista de la Construcción (UC), Last Planner y subcontratos](https://www.redalyc.org/pdf/1276/127620972005.pdf) | Quién actúa como "último planificador" y el compromiso de los subcontratistas. |
| R7 | [Ley 20.123 de subcontratación (BCN)](https://www.bcn.cl/leychile/navegar?idNorma=254080) y [Dirección del Trabajo, dictamen sobre facultades de la empresa principal](https://www.dt.gob.cl/portal/1626/w3-article-93827.html) | La relación laboral es entre el trabajador y su contratista; la empresa principal no dirige a esos trabajadores. No leímos el dictamen completo. |
| R8 | [Diario Constitucional, 9 de octubre de 2025](https://www.diarioconstitucional.cl/2025/10/09/dt-aclara-que-la-empresa-principal-carece-de-facultades-para-intervenir-en-la-contratacion-o-reemplazo-de-personal-subcontratado/) | Nota sobre un dictamen de 2025 de la DT en la misma línea. Fuente secundaria. |
| R9 | [U. de Chile, "Análisis del estado actual de gestión de bodega en obras de construcción de edificación en altura" (2015)](https://repositorio.uchile.cl/handle/2250/137693) | Cómo se gestionan las bodegas en edificios de la Región Metropolitana. Leímos solo el resumen. |
