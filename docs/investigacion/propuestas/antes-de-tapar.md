# Antes de Tapar (nombre propuesto): la idea completa

> **Qué es este documento:** la idea "Antes de Tapar" explicada de principio a fin, para que cualquiera la entienda aunque nunca haya pisado una obra. Incluye un ejemplo práctico, cómo funciona por dentro, qué construimos en la hackathon y el guion del pitch.
>
> **Estado:** propuesta alternativa, no decisión. Se basa en investigación pública ([09 · Validación](../09-validacion-antes-de-tapar.md)) y falta confirmarla con mentores. Todas las personas, empresas, montos y obras del ejemplo son **ficticios**.
>
> **"Antes de Tapar" es un nombre propuesto por el equipo**, no un producto que exista.

## Índice

1. [La idea en 30 segundos](#1-la-idea-en-30-segundos)
2. [Palabras que hay que conocer](#2-palabras-que-hay-que-conocer)
3. [El problema, contado simple](#3-el-problema-contado-simple)
4. [Ejemplo práctico: una semana en el Edificio Las Lilas](#4-ejemplo-práctico-una-semana-en-el-edificio-las-lilas)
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

En un edificio, las cañerías de agua van dentro de los muros. Antes de cerrar el muro, la ley exige probarlas para ver que no tengan fugas. Después de cerrado, una fuga se descubre cuando ya vive alguien: hay que romper el muro, reparar y volver a terminar.

El que instala las cañerías y el que cierra el muro son **dos empresas distintas**, y muchas veces no se hablan. El muro se cierra porque estaba en el plan, aunque la prueba no esté aprobada.

**Antes de Tapar es un agente de IA que, días antes de cada cierre, revisa qué departamentos tienen la prueba aprobada y cuáles no.** Persigue al que debe hacer la prueba, le avisa a calidad lo que falta firmar y le propone al jefe de terreno en qué orden cerrar. **Nunca aprueba una prueba: eso lo firma una persona.**

## 2. Palabras que hay que conocer

| Palabra | Qué significa |
|---|---|
| **Obra** | El lugar donde se está construyendo. |
| **Partida** | Una parte del trabajo con nombre propio: "instalación sanitaria", "tabiques", "pintura". |
| **Tabique** | Muro interior liviano, hecho con una estructura metálica y planchas. Primero se pone una cara, se pasan las cañerías por dentro y después se **tapa** con la segunda cara. |
| **Shaft** | Un ducto vertical por donde suben las cañerías de todo el edificio. También se tapa. |
| **Subcontratista** | Empresa especialista que hace una partida. Aquí hay dos: el **sanitario** (instala cañerías) y el **tabiquero** (cierra muros). |
| **Prueba de presión** | Se llena la cañería de agua a alta presión y se mira si la presión baja durante unos minutos. Si baja, hay una fuga. La ley exige hacerla **antes de cubrir** las cañerías. |
| **Protocolo** | La hoja (en papel o en una app) donde se registra una prueba o revisión: qué unidad, qué se probó, resultado, fecha y firmas. |
| **Autocontrol** | El subcontratista revisa su propio trabajo y lo registra en el protocolo antes de pedir la inspección. |
| **Liberar** | Cuando el encargado de calidad revisa el protocolo y firma, la partida queda "liberada": se puede seguir con lo que viene (por ejemplo, tapar). |
| **Encargado de calidad** | Persona de la constructora que revisa y firma los protocolos. |
| **Jefe de terreno** | Persona a cargo del día a día: decide quién trabaja en qué. |
| **ITO** | Inspección Técnica de Obra. El inspector del dueño del proyecto (el mandante). Revisa una parte de lo que la constructora ya revisó. |
| **Libro de obra** | Registro oficial de la obra donde se anotan instrucciones y aprobaciones. |
| **Postventa** | Los reclamos que llegan después de entregar el departamento. |

## 3. El problema, contado simple

1. El sanitario instala las cañerías de un baño. Debe hacer la prueba de presión, registrarla en el protocolo y pedir que calidad la revise.
2. El encargado de calidad tiene decenas de protocolos por revisar. Revisa cuando puede. Nadie le dice cuáles son urgentes.
3. El jefe de terreno armó el plan: "el miércoles, el tabiquero cierra los baños del piso 7".
4. El miércoles llega el tabiquero. Nadie le dice que un baño no está liberado. Lo cierra, porque eso dice el plan.
5. Si había una fuga, aparece meses después como mancha de humedad donde vive una familia.

**Por qué duele:**

- **Es obligatorio:** el reglamento de instalaciones sanitarias exige la prueba de presión "antes de ser cubiertas las tuberías".
- **Es caro después:** en un estudio de la Superintendencia de Servicios Sanitarios (SISS), el **69% de los reclamos de postventa** en viviendas nuevas eran de agua potable y alcantarillado (filtraciones, uniones mal hechas). Es un estudio antiguo (2006-2011), pero muestra dónde están los problemas.
- **No es falta de información.** El plan existe. Los protocolos existen, muchas veces en una app. **Lo que falta es alguien que, días antes, cruce las dos cosas departamento por departamento.** Ese es el trabajo del agente.

## 4. Ejemplo práctico: una semana en el Edificio Las Lilas

### Quiénes aparecen (todos ficticios)

| Persona o empresa | Rol | Qué quiere |
|---|---|---|
| **Marcela** | Encargada de calidad de la constructora | No firmar nada que no haya revisado, y que no se tape nada sin liberar. |
| **Jorge** | Jefe de terreno | Cumplir el plan y que ninguna cuadrilla quede parada. |
| **Sanitarios Quillay** | Subcontratista sanitario | Terminar sus baños y que se los paguen. |
| **Tabiques Laurel** | Subcontratista tabiquero, con una cuadrilla que cierra 2 baños por día | Trabajar todos los días: le pagan por baño cerrado. |
| **Antes de Tapar** | El agente | Que ningún baño se cierre sin prueba liberada, sin parar a nadie. |

### Cómo están las cosas el lunes en la mañana

El piso 7 tiene 4 departamentos (701, 702, 703 y 704), con un baño cada uno.

**El plan original de Jorge:**

| Día | Tabiques Laurel cierra |
|---|---|
| Miércoles | Baños 701 y 702 |
| Jueves | Baños 703 y 704 |

**El estado real de las pruebas de presión:**

| Baño | Prueba hecha | Firmada por calidad | ¿Liberado? |
|---|---|---|---|
| 701 | Sí | Sí | Sí |
| 702 | Sí | No (Marcela aún no la revisa) | No |
| 703 | Sí | Sí | Sí |
| 704 | No | No | No |

Nadie tiene esta tabla. Jorge mira el plan. Marcela mira su pila de protocolos. El agente es el primero que junta las dos cosas.

### Lo que pasa, día por día

**Lunes, 8:00. El agente revisa los próximos 3 días.**
Ve que el miércoles se cierra el 702 y no está liberado, y que el jueves se cierra el 704 y ni siquiera tiene prueba.

**Lunes, 8:05. Hace lo que puede hacer solo.**

- A Sanitarios Quillay: *"El baño 704 se cierra el jueves y no tiene prueba de presión registrada. ¿Cuándo la pueden hacer?"*
- A Marcela: *"El protocolo del 702 está hecho y sin tu firma. Ese baño se cierra el miércoles."*

Preguntar y recordar no tiene riesgo, así que lo hace sin pedir permiso.

**Lunes, 8:10. Le propone a Jorge un nuevo orden.**

> **2 de los 4 baños del piso 7 no están liberados. Propongo cambiar el orden de cierre para que Tabiques Laurel no quede parado ni cierre algo sin liberar.**
>
> | Día | Plan original | Propuesta |
> |---|---|---|
> | Miércoles | 701 y 702 | **701 y 703** (los dos liberados) |
> | Jueves | 703 y 704 | **702 y 704**, solo si se liberan antes del miércoles en la tarde |
>
> [Aprobar] [Corregir]

Jorge aprueba. Le cuesta cero: es la misma cuadrilla, el mismo piso, en otro orden.

**Lunes, 11:00. El sanitario sube un protocolo que no calza.**
Sanitarios Quillay sube la foto de un protocolo para el 704. El agente lee los datos de la hoja y ve que dice **"Depto. 702"**. Es una copia del protocolo equivocado.
El agente no opina sobre la prueba; solo ve que el documento no es del baño correcto:
*"El protocolo que subieron dice 702, no 704. ¿Pueden subir el del 704?"*
El sanitario responde: *"Error nuestro. El 704 lo probamos mañana a las 10:00."*

**Lunes, 15:00. Marcela corrige algo que el agente no sabía.**
Marcela revisa el protocolo del 702. Ve que la presión bajó durante la prueba: **hay una fuga**. No lo firma y lo marca como rechazado: *"Hay que reparar y repetir la prueba."*
El agente no podía saberlo: no juzga si una prueba está bien hecha. Lo que sí hace es actualizar todo:

- Le avisa a Sanitarios Quillay: *"El 702 fue rechazado por calidad. Hay que reparar y repetir la prueba antes del jueves."*
- Le avisa a Jorge: *"El 702 sigue en el jueves, pero en riesgo. Si no se libera a tiempo, pasa al viernes."*

**Martes, 10:00 a 12:00. Se libera el 704.**
El sanitario prueba el 704 y sube el protocolo correcto. Marcela lo revisa y firma. El agente lo marca como liberado.

**Martes en la tarde y miércoles, 9:00. Se libera el 702.**
El sanitario repara la unión el martes en la tarde y repite la prueba el miércoles a las 9:00. Marcela firma a las 10:00. El agente lo marca como liberado y confirma a Jorge que el jueves va según lo acordado.

**Miércoles.** Tabiques Laurel cierra 701 y 703.
**Jueves.** Tabiques Laurel cierra 702 y 704. Los cuatro baños quedaron cerrados con la prueba liberada, y la cuadrilla nunca quedó parada.

### Quién sabe qué, en cada momento

| Momento | Marcela (calidad) | Jorge (terreno) | Sanitarios Quillay | Tabiques Laurel | Agente |
|---|---|---|---|---|---|
| Lunes 8:00 | Tiene el 702 en su pila, sin apuro. | Cree que el miércoles se cierran 701 y 702. | No sabe que el 704 se cierra el jueves. | Cree que el miércoles cierra 701 y 702. | Ve que 702 y 704 no están liberados. |
| Lunes 8:10 | Sabe que el 702 es urgente. | Aprobó el nuevo orden. | Sabe que debe probar el 704. | Le avisan: miércoles 701 y 703. | Registró todo. |
| Lunes 11:00 | — | — | Subió el protocolo equivocado. | — | Detecta que dice 702 y lo observa. |
| Lunes 15:00 | Sabe que el 702 tiene fuga (el agente no lo sabía). | Sabe que el 702 está en riesgo. | Sabe que debe reparar el 702. | — | Actualiza estados y avisa. |
| Miércoles 10:00 | Firmó 704 y 702. | Sabe que el jueves va. | Terminó. | Sabe que el jueves cierra 702 y 704. | Todo liberado. |

**Sin el agente:** el miércoles Tabiques Laurel cierra el 702 con la fuga adentro, porque así decía el plan. Meses después aparece una mancha de humedad en un departamento vendido. Hay que romper, reparar y volver a terminar. *Ejemplo ficticio: si eso costara $350.000 por baño, un piso con dos baños así serían $700.000, más el reclamo de la familia.*
**Con el agente:** la fuga se encuentra antes de tapar, se repara en una tarde y nadie queda parado.

## 5. Cómo funciona por dentro

### El ciclo

```
Todos los días (o cuando llega un mensaje o un protocolo)
        │
        ▼
1. Lee el plan de los próximos 3 días hábiles
        │   ¿qué se va a tapar, en qué unidad?
        ▼
2. Cruza con las reglas de calidad
        │   "antes de cerrar un baño: prueba de presión firmada"
        ▼
3. Cruza con el estado de los protocolos (app, planilla o foto)
        │   por unidad: ¿hecha? ¿firmada? ¿rechazada?
        ▼
4. Lee los documentos nuevos (IA)
        │   unidad, tipo de prueba, fecha, ¿tiene firmas?
        │   NO opina si la prueba está bien hecha
        ▼
5. Detecta lo que falta (reglas en código)
        │   unidades que se tapan sin liberar; documentos que no calzan
        ▼
6. Hace lo que puede hacer solo
        │   pide la prueba al que instaló, recuerda a calidad, observa documentos
        ▼
7. Propone a la persona responsable  ──► se detiene y espera
        │   nuevo orden de cierre que no deje a nadie parado
        ▼
8. Calidad firma o rechaza; terreno aprueba o corrige el orden
        │   un rechazo cambia el estado y reinicia el ciclo para esa unidad
        ▼
9. Avisa a los involucrados y deja registro
```

### Qué hace la IA, qué hace el código y qué decide una persona

| Parte | Quién lo hace | Por qué |
|---|---|---|
| Leer un protocolo (foto o PDF) y sacar unidad, tipo de prueba, fecha y si tiene firmas | **IA** | Los protocolos vienen en formatos distintos, a veces en papel. |
| Redactar los mensajes a subcontratistas, calidad y terreno | **IA** | Que sean claros y cortos. |
| Decidir qué protocolo exige cada cierre | **Código** (reglas escritas por calidad) | Las reglas las define un experto, no la IA. |
| Detectar qué unidades se tapan sin liberar y armar el nuevo orden | **Código** | Tiene que ser exacto y explicable. |
| Decir si una prueba está bien hecha y liberar la partida | **Persona** (encargado de calidad) | Es una responsabilidad técnica y legal. |
| Aprobar el cambio de orden | **Persona** (jefe de terreno) | Él maneja a las cuadrillas. |

## 6. Las 5 preguntas del agente

| Pregunta | Respuesta |
|---|---|
| **¿Quién es su dueño?** | El encargado de calidad de la constructora. El jefe de terreno recibe las propuestas de orden de cierre. |
| **¿Cuándo actúa?** | Cada mañana revisa los cierres de los próximos 3 días hábiles. También cuando alguien sube un protocolo o calidad firma o rechaza uno. |
| **¿Hasta dónde llega solo?** | Pide pruebas al subcontratista, recuerda a calidad lo urgente, observa documentos que no calzan y propone un orden de cierre. **No libera partidas, no dice si una prueba está bien y no cambia el plan oficial.** |
| **¿Cómo se corrige?** | Calidad puede rechazar un protocolo (el agente actualiza todo). Terreno puede corregir el orden propuesto. Calidad puede editar las reglas ("antes de cerrar shaft también pedir prueba de alcantarillado"). Todo queda registrado. |
| **¿Qué necesita para funcionar en una empresa real?** | El plan de obra por unidad, las reglas de calidad de la empresa, acceso a los protocolos (exportación de su app de calidad, planilla o fotos) y un canal con los subcontratistas (WhatsApp o correo). |

## 7. Quién más hace algo parecido y por qué nosotros

| Referente (empresa real) | País | Qué hace | Qué no hace (según su página) |
|---|---|---|---|
| CalidPro, Control ObraX, Calidad Cloud, Sisip, OnStageObra, OneMake | Chile | Protocolos digitales, firmas, solicitudes de inspección y liberación. | No describen un cruce con el plan de los próximos días ni coordinar entre dos subcontratistas. |
| Calidad Planner | Chile | Revisión de calidad por ubicación y vínculo entre calidad y avance. | No revisamos si persigue el pendiente entre instalador, calidad y quien cierra antes de un cierre. |
| Procore, Fieldwire | EE. UU. | Inspecciones programadas por fecha y formularios. | No encontramos que bloqueen o avisen un cierre por unidad. |
| PlanRadar | Austria | Calidad por etapas y puntos de control. | Ídem. |
| Sitemate | Australia | App de "puntos de detención". | Ídem. |
| Novade | Singapur | Solicitudes de inspección por ubicación. | Ídem. |

**Nuestra diferencia (hipótesis por validar):** hay apps que ya vinculan calidad con avance (por ejemplo, Calidad Planner), así que no decimos que solo guarden protocolos. **Antes de Tapar usa el plan de los próximos días como disparador y persigue activamente el pendiente entre el instalador, calidad y quien cierra**, antes de que se tape. No reemplaza la app de calidad: la usa como fuente. Ver [13 · Priorización](../13-priorizacion-bim-y-nuevas-oportunidades.md).

Detalle y fuentes: [09 · Validación de Antes de Tapar](../09-validacion-antes-de-tapar.md).

## 8. Qué construimos en la hackathon

### Sí construimos

| Pieza | Qué es | Datos |
|---|---|---|
| Plan de obra | Planilla con unidad, actividad de cierre, subcontratista y fecha. | Sintéticos. |
| Reglas de calidad | Una sola regla para la demo: "antes de cerrar un baño, prueba de presión firmada". | Escrita por nosotros; validar con un mentor. |
| Protocolos | Hojas de protocolo en PDF o foto, algunas correctas y otras con errores sembrados (otra unidad, sin firma). | Sintéticos, hechos por nosotros. |
| El agente | Revisa, cruza, lee protocolos, detecta, pide y propone. | — |
| Bandeja de calidad y de terreno | Pantalla con el estado por unidad (verde, amarillo, rojo), protocolos por firmar y la propuesta de orden. | — |
| Canal con subcontratistas | WhatsApp o correo de prueba. Un integrante hace de sanitario. | Mensajes escritos en vivo. |
| Registro | Historial de qué se pidió, qué se firmó, qué se rechazó y qué se decidió. | — |

### No construimos

Una app de protocolos nueva, análisis de fotos para decir si algo está bien hecho, conexión real con CalidPro u otra app, BIM, sensores ni certificación técnica. Lo decimos en el pitch: "en una empresa real leemos los protocolos de la app que ya usan; aquí los simulamos".

### Stack sugerido (a decidir con el equipo)

El mismo que Reagenda: Next.js + TypeScript, base de datos simple (Supabase o SQLite), la API de un modelo de IA con salida estructurada validada con Zod (también para leer fotos de protocolos) y correo de prueba o bot de WhatsApp/Telegram.

## 9. La demo

La regla más importante: **el protocolo se sube en vivo**, no está precargado. Así el jurado ve que el agente lee un documento nuevo.

1. Pantalla: piso 7 del Edificio Las Lilas (ficticio), 4 baños. Dos en verde, dos en rojo. Plan del miércoles: 701 y 702.
2. Apretamos "revisar ahora". El agente detecta que el 702 se cierra sin liberar y propone cerrar 701 y 703 primero. Aprobamos.
3. **Un integrante, desde su celular, sube la foto de un protocolo** para el 704 que en realidad dice 702. El agente lo observa: "este protocolo es de otra unidad".
4. Sube el correcto. El agente lo lee y lo deja "por firmar". **No lo libera.**
5. La encargada de calidad (otro integrante) rechaza el 702: "hay fuga". El agente actualiza el estado, avisa al sanitario y marca el jueves en riesgo.
6. Se firma el 704. Todo queda en verde menos el 702, con el registro completo.

## 10. Guion del pitch (3 minutos)

> La duración oficial no está confirmada (ver [CONTEXT.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/CONTEXT.md)). Este guion es para ensayar y ajustar.

| Tiempo | Qué decimos | Qué se ve |
|---|---|---|
| 0:00 a 0:30 | **Problema.** "Una familia se cambia a su departamento nuevo. A los tres meses aparece una mancha de humedad en el baño. La cañería tenía una fuga desde antes de cerrar el muro. En Chile, la mayoría de los reclamos de postventa son de agua y alcantarillado." | Foto o dibujo de un muro con humedad. |
| 0:30 a 0:50 | **La causa.** "La prueba existía, pero el que cierra el muro y el que revisa la prueba no se hablaron. El muro se cerró porque estaba en el plan. Antes de Tapar cruza el plan con las pruebas, departamento por departamento, días antes." | Nombre y frase de una línea. |
| 0:50 a 2:10 | **Demo en vivo** (pasos 2 a 6 de la sección 9). | La aplicación. |
| 2:10 a 2:35 | **Las 5 preguntas.** "Su dueño es calidad. Actúa cada mañana y cuando llega un protocolo. Pide, recuerda y propone el orden solo, pero nunca libera una partida. Se corrige con cada firma o rechazo. En una empresa real lee los protocolos de la app que ya usan." | Tabla de las 5 preguntas. |
| 2:35 a 2:50 | **Por qué nosotros.** "Hay muchas apps que guardan protocolos. Ninguna que encontramos mira qué se va a tapar mañana y mueve a la gente antes." | Tabla de competencia, corta. |
| 2:50 a 3:00 | **Cierre.** "Para un piloto necesitamos un piso en obra gruesa terminada, su plan y sus protocolos. En dos semanas contamos cuántos cierres sin liberar evitamos." | Contacto del equipo. |

## 11. Preguntas difíciles del jurado

| Pregunta probable | Cómo respondemos |
|---|---|
| "¿Esto no lo hace ya CalidPro, Control ObraX o Procore?" | Esas apps guardan y firman protocolos. No encontramos que miren el plan de los próximos días ni que coordinen entre el subcontratista que instala y el que tapa. Las usamos como fuente; no las reemplazamos. |
| "¿La IA decide si una prueba está bien?" | No. La IA solo lee qué dice el documento (unidad, fecha, firmas). Si la prueba está bien la decide el encargado de calidad, y eso es intencional. |
| "¿Y si el subcontratista miente en el protocolo?" | El agente no reemplaza la revisión de calidad ni de la ITO. Lo que evita es que se tape algo que nadie revisó. |
| "¿Y si el plan no está por departamento?" | En la demo lo está. En una empresa real, el plan por unidad suele existir para obra fina; si no, se parte con los cierres más críticos (baños y shafts). *Hipótesis a confirmar.* |
| "¿Cuánto ahorra?" | No lo inventamos: en un piloto contamos cierres sin liberar evitados y días de cuadrilla parada. En la demo mostramos un ejemplo ficticio con sus supuestos. |
| "¿Por qué no lo hace el jefe de terreno?" | Podría, pero tendría que cruzar cada mañana decenas de unidades con decenas de protocolos. Es justo el trabajo repetitivo que se puede delegar. |

## 12. Qué falta confirmar

Esto se pregunta a los mentores **antes** de escribir código. Si las respuestas no calzan, cambiamos de idea (ver [IDEAS.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/IDEAS.md)).

| # | Pregunta | Si la respuesta es mala |
|---|---|---|
| 1 | ¿Les ha pasado que se tapa sin protocolo liberado? ¿Cuándo fue la última vez? | Si casi nunca pasa, el problema es menor. |
| 2 | ¿Quién revisa hoy, antes de tapar, que la unidad esté liberada? ¿Con qué herramienta? | Si ya lo hace un sistema, la idea no se sostiene. |
| 3 | ¿Su app de calidad les avisa antes de un cierre? | Si sí, ya está resuelto. |
| 4 | ¿Quién pide la inspección: el que instala, el que tapa o calidad? | Cambia a quién le habla el agente. |
| 5 | ¿Qué pasa cuando el tabiquero llega y la unidad no está liberada? | Define si el costo es retrabajo, cuadrilla parada o ambos. |
