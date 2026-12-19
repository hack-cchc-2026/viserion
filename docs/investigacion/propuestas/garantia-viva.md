# Garantía Viva (nombre propuesto): la idea completa

> **Qué es este documento:** la segunda idea del top 3, explicada de principio a fin para que cualquiera la entienda aunque nunca haya visto una boleta de garantía. Incluye un ejemplo práctico, cómo funciona por dentro, qué construimos en la hackathon y el guion del pitch.
>
> **Estado:** propuesta, no decisión. Se basa en investigación pública ([08 · Validación](../08-validacion-garantia-viva.md)) y falta confirmarla con mentores. Todas las personas, empresas, obras, montos y cláusulas del ejemplo son **ficticios**.
>
> **"Garantía Viva" es un nombre propuesto por el equipo**, no un producto que exista.

## Índice

1. [La idea en 30 segundos](#1-la-idea-en-30-segundos)
2. [Palabras que hay que conocer](#2-palabras-que-hay-que-conocer)
3. [El problema, contado simple](#3-el-problema-contado-simple)
4. [Ejemplo práctico: el contrato de la Escuela Los Robles](#4-ejemplo-práctico-el-contrato-de-la-escuela-los-robles)
5. [Cómo funciona por dentro](#5-cómo-funciona-por-dentro)
6. [Las 5 preguntas del agente](#6-las-5-preguntas-del-agente)
7. [Quién más hace algo parecido y por qué nosotros](#7-quién-más-hace-algo-parecido-y-por-qué-nosotros)
8. [Qué construimos en la hackathon](#8-qué-construimos-en-la-hackathon)
9. [La demo](#9-la-demo)
10. [Guion del pitch (3 minutos)](#10-guion-del-pitch-3-minutos)
11. [Preguntas difíciles del jurado](#11-preguntas-difíciles-del-jurado)
12. [Qué falta confirmar](#12-qué-falta-confirmar)

---

## 1. La idea en 30 segundos

Cuando una constructora gana un contrato, tiene que entregar **garantías**: documentos de un banco o una aseguradora que dicen "si esta constructora no cumple, nosotros pagamos". Esas garantías tienen monto y fecha de vencimiento, y **tienen que calzar con el contrato**.

El problema aparece cuando el contrato cambia: se alarga el plazo o se agregan obras. Entonces las garantías quedan cortas y hay que ajustarlas en pocos días. Si nadie se da cuenta, o si el banco emite la garantía con un error, la constructora puede perder la garantía completa, que son decenas de millones.

**Garantía Viva es un agente de IA que lee cada cambio de contrato, calcula qué garantías hay que ajustar y para cuándo, y revisa que lo que emite el banco esté correcto.** El agente calcula y revisa; **pedir garantías y entregarlas lo aprueba una persona**.

## 2. Palabras que hay que conocer

| Palabra | Qué significa |
|---|---|
| **Mandante** | Quien encarga y paga la obra. Puede ser un servicio público (como el MOP o un SERVIU) o una empresa privada. |
| **Contratista** | La constructora que hace la obra. Es quien entrega las garantías. |
| **Garantía** | Un documento que asegura que el contratista va a cumplir. Si no cumple, el mandante la **cobra** y recibe la plata. |
| **Boleta de garantía** | Una garantía emitida por un banco. Para emitirla, el banco usa la línea de crédito de la constructora o le pide depositar el monto completo. Cuesta una comisión. |
| **Póliza de garantía** | Lo mismo, pero emitida por una compañía de seguros. Cada vez se usa más. |
| **Garantía de fiel cumplimiento** | La garantía principal: asegura que el contratista termine la obra como dice el contrato. Suele ser un porcentaje del monto del contrato. |
| **Vigencia** | Hasta qué fecha vale la garantía. Después de esa fecha, el mandante ya no puede cobrarla. |
| **Prórroga** | Pedirle al banco que alargue la vigencia de una boleta que ya existe. |
| **Modificación de contrato** | Un documento oficial que cambia el contrato: más plazo, más obras o ambos. En el sector público suele ser una **resolución**. |
| **Bases** | Las reglas del contrato, escritas antes de la licitación. Dicen, por ejemplo, cuánto tiempo después del término debe vencer la garantía. |
| **ITO (Inspección Técnica de Obra)** | La persona que el mandante pone para revisar la obra y los documentos del contratista. |
| **Tesorería** | El área de finanzas de la constructora que maneja bancos, pagos y garantías. |

## 3. El problema, contado simple

1. Una constructora gana un contrato. Entrega una boleta de garantía que vence 90 días después del término de la obra, como piden las bases.
2. Meses después, el mandante aprueba más plazo y más obras. La resolución llega al correo del administrador del contrato, que está en la obra.
3. Las bases dicen que la garantía debe vencer siempre 90 días después del término. Como el término cambió, **la garantía ya no alcanza**. Además, las obras nuevas necesitan una garantía adicional.
4. Hay un plazo corto para entregar las garantías ajustadas. Pero tesorería, que maneja decenas de garantías en una planilla, todavía no sabe que el contrato cambió *(hipótesis a confirmar)*.
5. Cuando por fin se pide la prórroga, el banco la emite. Nadie revisa con cuidado si la fecha nueva es la correcta.

**Por qué duele:**

- **La regla es real.** El reglamento de contratos del MOP (DS 75, artículo 96) dice que si aumenta el plazo, hay que extender la vigencia de las garantías, y que los aumentos de obra necesitan su propia garantía.
- **El castigo es caro.** El protocolo del MINVU dice que si el contratista no entrega la renovación al menos una semana antes del vencimiento, se inician los trámites para **cobrar** la boleta.
- **Las garantías cuestan.** Cada boleta usa línea de crédito o plata depositada, y cada prórroga cuesta una comisión.
- **Avisar vencimientos ya está resuelto** (ConstruIT, Control ObraX y otros lo hacen). Lo que nadie revisa es si el contrato cambió y si el banco emitió lo que corresponde. **Ese es el trabajo del agente.**

## 4. Ejemplo práctico: el contrato de la Escuela Los Robles

### Quiénes aparecen (todos ficticios)

| Persona o empresa | Rol | Qué quiere |
|---|---|---|
| **Constructora Altamira** (ficticia) | Contratista: construye la ampliación de la Escuela Los Robles por $850.000.000. | No perder ninguna garantía y no gastar de más en bancos. |
| **Sofía** | Jefa de tesorería de la constructora. Maneja unas 40 garantías de varias obras. | Saber a tiempo qué garantía hay que pedir, y que salga bien a la primera. |
| **Andrés** | Administrador del contrato. Trabaja en la obra. | Que la obra avance. Las garantías no son su tema principal. |
| **Servicio Regional de Obras** (ficticio) | Mandante: el servicio público que encargó la obra. | Tener siempre garantías vigentes y correctas. |
| **Marcela** | ITO del mandante. Recibe y revisa las garantías. | Que el contratista entregue todo en plazo. |
| **Banco A** y **Aseguradora B** | Emiten las garantías. | Cobrar su comisión y emitir lo que se les pide. |
| **Garantía Viva** | El agente, trabaja para la constructora. | Detectar a tiempo qué garantía cambia y que el documento emitido sea el correcto. |

### Lo que dice el contrato (cláusulas de ejemplo)

| Dato | Valor |
|---|---|
| Monto del contrato | $850.000.000 |
| Término original | 30 de junio de 2027 |
| Garantía de fiel cumplimiento | 5% del contrato = **$42.500.000**, boleta del Banco A |
| Regla de vigencia | La garantía debe vencer **al menos 90 días después del término** del contrato. |
| Vencimiento actual de la boleta | 30 de junio + 90 días = **28 de septiembre de 2027** |
| Si hay aumento de obras | Nueva garantía del 5% del aumento, con el mismo vencimiento. |
| Plazo para entregar garantías ajustadas | 15 días corridos desde que se notifica la modificación. |
| Instrumentos aceptados | Boleta bancaria o póliza de garantía. |

### Lo que pasa, día por día

**Día 1, martes 4 de mayo de 2027, 10:00. Llega la modificación.**
El mandante notifica una resolución: el término pasa del **30 de junio al 30 de septiembre de 2027** (92 días más) y se agregan obras por **$60.000.000**. Andrés la reenvía al correo que lee el agente, como hace con todo documento del contrato.

**Día 1, 10:02. El agente lee y calcula.**

| Qué revisa | Resultado |
|---|---|
| Nuevo término | 30 de septiembre de 2027 |
| Vencimiento exigido | 30 de septiembre + 90 días = **29 de diciembre de 2027** |
| Boleta de fiel cumplimiento (vence 28 de septiembre) | **Queda corta por 92 días.** Hay que prorrogarla hasta el 29 de diciembre. |
| Aumento de obras de $60.000.000 | Necesita una **garantía nueva de $3.000.000** (5%), que venza el 29 de diciembre. |
| Plazo de entrega | 4 de mayo + 15 días = **19 de mayo de 2027** |

Cada número muestra de dónde salió: qué cláusula, qué página de la resolución.

**Día 1, 10:05. Se detiene y le propone a Sofía.**

> **Contrato Escuela Los Robles: la resolución del 4 de mayo obliga a ajustar 2 garantías antes del 19 de mayo.**
>
> | Garantía | Qué hay que hacer | Con quién |
> |---|---|---|
> | Fiel cumplimiento, $42.500.000 | Prorrogar del 28 de septiembre al 29 de diciembre de 2027 | Banco A (la emitió) |
> | Aumento de obras, $3.000.000 | Emitir nueva, con vencimiento el 29 de diciembre de 2027 | Banco A (propuesta) |
>
> [Aprobar] [Cambiar] [Rechazar]

El agente no pide nada al banco por su cuenta, porque cada solicitud cuesta una comisión y usa línea de crédito.

**Día 1, 11:30. Sofía corrige.**
Sofía sabe algo que el agente no sabe: *"La línea del Banco A está casi llena este mes. La de $3 millones pídela como póliza a la Aseguradora B."*
El agente revisa que las bases acepten pólizas (sí, las aceptan), registra la preferencia ("si la línea del Banco A está llena, usar póliza") y ajusta la propuesta. Sofía aprueba.

**Día 1, 11:35. El agente envía lo aprobado.**
Le escribe al ejecutivo del Banco A pidiendo la prórroga y a la Aseguradora B pidiendo la póliza, con el monto, el vencimiento, el beneficiario y el texto exacto que exigen las bases.

**Día 3, jueves 6 de mayo. El banco responde con un error.**
Llega el PDF de la prórroga. El agente lo lee y lo compara con lo pedido:

| Dato | Pedido | Emitido | ¿Calza? |
|---|---|---|---|
| Monto | $42.500.000 | $42.500.000 | Sí |
| Beneficiario | Servicio Regional de Obras | Servicio Regional de Obras | Sí |
| Vencimiento | 29 de diciembre de 2027 | **29 de noviembre de 2027** | **No: le falta un mes** |

Pedir la corrección de un error en algo ya aprobado está dentro de lo que el agente puede hacer solo. Le escribe al banco: *"La prórroga dice 29/11/2027; lo solicitado es 29/12/2027. Por favor corregir."* Le avisa a Sofía.

**Día 7, lunes 10 de mayo. Llegan los documentos correctos.**
El banco envía la prórroga corregida. La aseguradora envía la póliza por $3.000.000 con vencimiento el 29 de diciembre. El agente revisa ambas: todo calza.

**Día 7, 12:00. Prepara la entrega y se detiene otra vez.**
Arma la carta de entrega al mandante con las dos garantías. Andrés la revisa y la aprueba.

**Día 8, martes 11 de mayo. Entrega.**
Andrés entrega las garantías a Marcela, la ITO, **8 días antes del plazo**. El agente registra todo y agenda la próxima revisión: avisar 60 días antes del 29 de diciembre por si el contrato vuelve a cambiar.

### Quién sabe qué, en cada momento

| Momento | Andrés (obra) | Sofía (tesorería) | Banco A | Marcela (ITO) | Garantía Viva |
|---|---|---|---|---|---|
| Día 1, 10:00 | Recibió la resolución. No sabe que afecta las garantías. | No sabe que el contrato cambió. | No sabe nada. | Sabe que la constructora debe entregar garantías ajustadas. | Recibe la resolución. |
| Día 1, 10:05 | Igual. | Recibe la propuesta con 2 garantías y el plazo. | No sabe nada. | Igual. | Calculó qué cambia y para cuándo. |
| Día 1, 11:30 | Igual. | Corrige: la nueva va como póliza. | No sabe nada. | Igual. | Aprende que la línea del Banco A está llena. |
| Día 3 | Igual. | Sabe que el banco se equivocó. | Emitió con un mes menos, sin darse cuenta. | Igual. | Detecta el error y pide corrección. |
| Día 7 | Revisa y aprueba la carta. | Sabe que todo está correcto. | Corrigió. | Igual. | Verificó ambas garantías. |
| Día 8 | Entregó. | Igual. | Igual. | Recibe garantías correctas, 8 días antes del plazo. | Registró todo. |

**Sin el agente** (hipótesis): la resolución se queda en el correo de Andrés. Tesorería se entera cuando la ITO reclama, con pocos días para conseguir las garantías. Y la boleta con vencimiento el 29 de noviembre pasa sin que nadie lo note: el problema aparece en noviembre, cuando la boleta está por vencer y la obra sigue cubierta por el contrato. Ahí el mandante puede cobrar $42.500.000.
**Con el agente:** el mismo día se sabe qué hay que hacer, y el error del banco se corrige en dos días.

## 5. Cómo funciona por dentro

### El ciclo

```
Llega un documento del contrato o del banco
        │
        ▼
1. Identifica qué es
        │   resolución de modificación, garantía emitida, acta de recepción
        ▼
2. Extrae los datos (IA)
        │   nuevo término, monto del aumento / monto, vencimiento, beneficiario de la garantía
        ▼
3. Cruza con el contrato y el registro de garantías (código)
        │   ¿qué garantías cubren este contrato? ¿qué exigen las bases?
        ▼
4. Calcula (código)
        │   vencimiento exigido, montos nuevos, plazo de entrega
        ▼
5. Propone a tesorería  ──► se detiene y espera
        │
        ▼
6. La persona aprueba, cambia o rechaza
        │   las correcciones quedan como preferencias (ej.: "línea del Banco A llena → póliza")
        ▼
7. Envía la solicitud aprobada al banco o aseguradora
        │
        ▼
8. Revisa la garantía emitida contra lo pedido (código)
        │   si hay error, pide corrección solo; si calza, sigue
        ▼
9. Prepara la entrega al mandante  ──► se detiene: una persona entrega
        │
        ▼
10. Registra todo y agenda la próxima revisión
```

### Qué hace la IA, qué hace el código y qué decide una persona

| Parte | Quién lo hace | Por qué |
|---|---|---|
| Leer la resolución y la garantía en PDF y sacar fechas, montos y nombres | **IA** (modelo de lenguaje con salida estructurada) | Cada mandante y cada banco escribe distinto. |
| Redactar las solicitudes al banco y la carta al mandante | **IA** | Que el texto sea claro y completo. |
| Calcular el vencimiento exigido, los montos y el plazo de entrega | **Código** (reglas) | Una fecha mal calculada puede costar decenas de millones. Tiene que ser exacta y auditable. |
| Comparar la garantía emitida con lo pedido | **Código** (reglas) | Es una comparación dato por dato; no se deja a interpretación. |
| Pedir una garantía nueva o una prórroga | **Persona** (tesorería) | Cuesta comisión y usa línea de crédito. |
| Entregar las garantías al mandante | **Persona** (administrador del contrato) | Es un acto formal ante el mandante. |

## 6. Las 5 preguntas del agente

| Pregunta | Respuesta |
|---|---|
| **¿Quién es su dueño?** | La jefa o el jefe de tesorería de la constructora. El administrador del contrato es quien le hace llegar los documentos y quien entrega las garantías. |
| **¿Cuándo actúa?** | Cuando llega un documento que cambia el contrato (más plazo, más obras, recepción), cuando llega una garantía emitida y 60 días antes de cada vencimiento. |
| **¿Hasta dónde llega solo?** | Lee, calcula, propone y revisa. Si una garantía emitida tiene un error, pide la corrección. **No pide garantías nuevas ni prórrogas sin aprobación, y no entrega nada al mandante.** |
| **¿Cómo se corrige?** | Tesorería puede cambiar o rechazar cada propuesta. Lo que corrige queda como preferencia (por ejemplo, qué banco usar). Cada cálculo muestra la cláusula y la página de donde salió. |
| **¿Qué necesita para funcionar en una empresa real?** | Los contratos y sus bases, el registro de garantías (hoy suele estar en una planilla o en el ERP), un correo donde lleguen las resoluciones y las garantías emitidas, y el contacto de los bancos y aseguradoras. |

## 7. Quién más hace algo parecido y por qué nosotros

| Referente (empresa real) | País | Qué hace | Qué no hace (según lo publicado) |
|---|---|---|---|
| ConstruIT, Control ObraX, OneMake | Chile | Registran boletas de garantía y avisan vencimientos. | No leen modificaciones de contrato ni revisan lo emitido por el banco. |
| Ademis | Chile | Controla condiciones contractuales de las garantías, además de vencimientos y renovaciones. | No revisamos si sigue automáticamente una modificación concreta ni si contrasta lo que emitió el banco. |
| Bancos (ej.: Banco de Chile) | Chile | Emiten boletas en forma digital. | No revisan si la boleta cumple el contrato. |
| Expiration Reminder, ConstructionOnline | EE. UU. | Registran garantías y avisan vencimientos. | Igual que arriba. |
| Bondtrack | Reino Unido | Gestiona garantías de constructoras en varios proyectos y países. | Solo encontramos una ficha sin funciones detalladas. |
| Komgo | Suiza | Plataforma para pedir y gestionar garantías con varios bancos. | Es para empresas grandes y bancos, no conecta con la obra. |
| eGuarantee@Gov | Singapur | Garantías electrónicas para contratos públicos. | Es una plataforma de emisión, no revisa cambios de contrato. |

**Nuestra diferencia (hipótesis por validar):** Ademis ya anuncia control de condiciones contractuales, así que no basta con decir que revisamos el contrato. **Garantía Viva sigue una modificación concreta hasta la garantía que deja corta y contrasta lo que el banco efectivamente emitió.** Las reglas se configuran por contrato y las revisa un especialista. Ver [13 · Priorización](../13-priorizacion-bim-y-nuevas-oportunidades.md).

Detalle y fuentes: [08 · Validación de Garantía Viva](../08-validacion-garantia-viva.md).

## 8. Qué construimos en la hackathon

### Sí construimos

| Pieza | Qué es | Datos |
|---|---|---|
| Contratos y bases | 2 o 3 contratos con sus cláusulas de garantía. | Sintéticos (inventados por nosotros). |
| Registro de garantías | Planilla con cada garantía: contrato, tipo, monto, banco, vencimiento. | Sintéticos. |
| Documentos de entrada | Resoluciones de modificación y garantías emitidas, en PDF. | Sintéticos, algunos con errores sembrados. |
| El agente | Lee, calcula, propone, revisa y pide correcciones. | — |
| Bandeja de tesorería | Pantalla con alertas, cálculos con su origen y botones aprobar, cambiar o rechazar. | — |
| Correo de prueba | Donde "el banco" responde. Un integrante hace de banco. | Mensajes escritos en el momento. |
| Registro | Historial de qué se detectó, qué se pidió y qué se entregó. | — |

### No construimos

Conexión real con bancos o aseguradoras, emisión de garantías, firma electrónica, conexión con un ERP ni cálculo de riesgo financiero. Lo decimos en el pitch: "en una empresa real se conecta a X; aquí lo simulamos".

### Stack sugerido (a decidir con el equipo)

Next.js + TypeScript, una base de datos simple (Supabase o SQLite), la API de un modelo de IA con salida estructurada validada con Zod, y una librería para leer PDF.

## 9. La demo

La regla más importante: **algo se escribe en vivo**. Así el jurado ve que el agente entiende un documento nuevo y no una pantalla preparada.

1. Pantalla: los contratos de Constructora Altamira (ficticia). Todas las garantías en verde.
2. Subimos la resolución de modificación de la Escuela Los Robles. El agente calcula: 2 garantías afectadas, plazo de entrega el 19 de mayo.
3. Tesorería corrige: "la nueva, como póliza". El agente ajusta y se aprueba.
4. **Le pedimos a alguien del jurado que invente la fecha de vencimiento que "puso el banco"**, y un integrante la escribe en el correo de respuesta del banco. Si la fecha no es el 29 de diciembre, el agente detecta el error y pide la corrección. Si el jurado pone justo la fecha correcta, el agente la aprueba: también sirve.
5. Llega la garantía corregida. El agente arma la carta de entrega y se muestra el registro.

## 10. Guion del pitch (3 minutos)

> La duración oficial no está confirmada (ver [CONTEXT.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/CONTEXT.md)). Este guion es para ensayar y ajustar.

| Tiempo | Qué decimos | Qué se ve |
|---|---|---|
| 0:00 a 0:30 | **Problema.** "Una constructora tiene una boleta de garantía por 42 millones. El mandante le da tres meses más de plazo. Buena noticia, ¿no? Pero la boleta ahora queda corta, hay 15 días para arreglarla y la resolución está en el correo de alguien en la obra. Si nadie se da cuenta, el mandante puede cobrar los 42 millones." | Una boleta y un calendario. |
| 0:30 a 0:50 | **La idea.** "Avisar vencimientos ya lo hacen muchos programas. Lo que nadie revisa es si el contrato cambió y si el banco emitió lo correcto. Garantía Viva hace esas dos cosas." | Nombre y frase de una línea. |
| 0:50 a 2:10 | **Demo en vivo** (pasos 2 a 5 de la sección 9). | La aplicación. |
| 2:10 a 2:35 | **Las 5 preguntas.** "Su dueña es tesorería. Actúa cuando llega un documento del contrato o del banco. Calcula, revisa y pide correcciones solo, pero no pide garantías nuevas ni entrega nada sin aprobación. Se corrige con cada decisión. En una empresa real se conecta al correo, al registro de garantías y a los contratos." | Tabla de las 5 preguntas. |
| 2:35 a 2:50 | **Por qué nosotros.** "El reglamento de contratos del MOP obliga a extender las garantías cuando cambia el plazo. Los sistemas actuales avisan cuando una garantía vence, pero no se dan cuenta cuando el contrato cambió." | Tabla de competencia, corta. |
| 2:50 a 3:00 | **Cierre.** "Para un piloto necesitamos una constructora con sus contratos y garantías. En un mes sabemos cuántas garantías quedaron cortas sin que nadie lo viera." | Contacto del equipo. |

## 11. Preguntas difíciles del jurado

| Pregunta probable | Cómo respondemos |
|---|---|
| "¿Esto no lo hace ya mi ERP?" | Los ERP que revisamos avisan vencimientos. No encontramos uno que lea la modificación del contrato y recalcule la garantía, ni que revise lo que emitió el banco. Nos podemos conectar a su registro, no reemplazarlo. |
| "¿Cada cuánto pasa esto?" | No lo sabemos todavía y es lo primero que queremos medir. En obras públicas, cada aumento de plazo obliga por reglamento a extender las garantías. |
| "¿Y si la IA lee mal una fecha?" | La IA solo extrae datos y siempre muestra de dónde los sacó. Los cálculos los hace código. Y nada se pide ni se entrega sin aprobación de una persona. |
| "¿Por qué no lo hace el mandante?" | El mandante también lo revisa, pero el que pierde la plata si sale mal es la constructora. Por eso el agente trabaja para ella. |
| "¿Qué pasa con contratos privados?" | Las reglas cambian según cada contrato. Por eso las reglas se configuran por contrato, a partir de sus bases. |
| "¿Cuánto ahorra?" | No lo inventamos. En el ejemplo, la garantía observada es de $42.500.000: es lo que está en riesgo, no un ahorro. El ahorro real se mide en un piloto. |

## 12. Qué falta confirmar

Esto se pregunta a los mentores **antes** de escribir código. Si las respuestas no calzan, cambiamos de idea (ver [IDEAS.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/IDEAS.md)).

| # | Pregunta | Si la respuesta es mala |
|---|---|---|
| 1 | ¿Cuántas garantías y cuántas modificaciones de contrato manejan al año? | Si son muy pocas, el problema es menor. |
| 2 | ¿Les han cobrado una garantía o han tenido una vencida o corta? | Si nunca pasa, el dolor no es suficiente. |
| 3 | ¿Quién revisa lo que emite el banco? ¿Han encontrado errores? | Si nunca hay errores, se cae la parte más diferenciadora. |
| 4 | ¿Usan ConstruIT, Control ObraX u otro sistema? ¿Qué hacen cuando cambia el contrato? | Si ya lo resuelven, no hay espacio. |
| 5 | ¿Le importa más a la constructora o al mandante? | Puede cambiar para quién trabaja el agente. |
