# Reagenda (nombre propuesto): la idea completa

> **Qué es este documento:** la idea favorita del equipo explicada de principio a fin, para que cualquiera la entienda aunque nunca haya pisado una obra. Incluye un ejemplo práctico, cómo funciona por dentro, qué construimos en la hackathon y el guion del pitch.
>
> **Estado:** propuesta, no decisión. Se basa en investigación pública ([07 · Validación](../07-validacion-reagenda.md)) y falta confirmarla con mentores. Todas las personas, empresas, montos y obras del ejemplo son **ficticios**.
>
> **"Reagenda" es un nombre propuesto por el equipo**, no un producto que exista.
>
> **Segmento:** constructoras de vivienda en obra urbana, donde el material se compra y se despacha de a poco según avance. Ajuste del 18 de diciembre tras la [mentoría](../14-mentoria-reagenda-y-eett.md).

## Encaje en las líneas temáticas

**Track principal recomendado: 2 · Agentes para la obra.** Validado contra el Anexo 1 de las bases oficiales, pp. 15–16, y el resumen [01 · Bases y estrategia](../01-bases-y-estrategia.md), el 18 de diciembre de 2026. Es una recomendación de clasificación; no acredita una asignación formal del equipo.

| Aspecto de Reagenda | Correspondencia con las bases |
|---|---|
| Anticipa materiales que no estarán disponibles para una actividad. | El Track 2 menciona expresamente anticipar faltantes de materiales. |
| Evalúa frentes disponibles y propone cambios para una cuadrilla. | El Track 2 comprende planificación y coordinación de cuadrillas en terreno. |
| Cruza plan semanal, bodega y restricciones. | El Track 2 incluye planificación y bodega, y seguimiento de restricciones hasta liberarlas. |
| Su dueño es el jefe de terreno y la aprobación afecta la ejecución próxima. | Sus usuarios y su resultado central corresponden a la operación de la obra. |

**Cruce secundario: Track 3 · Cadena de valor.** La interacción con proveedores y compras conecta actores, pero sirve al objetivo principal de mantener actividades ejecutables. No convierte a Reagenda en una solución principalmente financiera o contractual. Las bases permiten cruces entre líneas (p. 5).

El Track 1 sería secundario solo si el alcance incorporara coordinación de diseño o revisiones técnicas. Usar BIM como fuente no cambia por sí solo el track: la clasificación depende del trabajo que ejecuta el agente.

**Frase para postulación o pitch:** «Reagenda (nombre propuesto) se enmarca en el Track 2, Agentes para la obra: anticipa faltantes de materiales y propone alternativas de ejecución para las cuadrillas, sujetas a aprobación del jefe de terreno. Se conecta con proveedores y compras como cruce secundario con el Track 3».

Ver el detalle de la [validación de encaje](../12-encaje-track-reagenda.md).

## Índice

1. [La idea en 30 segundos](#1-la-idea-en-30-segundos)
2. [Palabras que hay que conocer](#2-palabras-que-hay-que-conocer)
3. [El problema, contado simple](#3-el-problema-contado-simple)
4. [Ejemplo práctico: una semana en el Edificio Los Aromos](#4-ejemplo-práctico-una-semana-en-el-edificio-los-aromos)
5. [Cómo funciona por dentro](#5-cómo-funciona-por-dentro)
6. [Las 5 preguntas del agente](#6-las-5-preguntas-del-agente)
7. [Quién más hace algo parecido y por qué nosotros](#7-quién-más-hace-algo-parecido-y-por-qué-nosotros)
8. [Qué construimos en la hackathon](#8-qué-construimos-en-la-hackathon)
9. [La demo](#9-la-demo)
10. [Guion del pitch (3 minutos)](#10-guion-del-pitch-3-minutos)
11. [Preguntas difíciles del jurado](#11-preguntas-difíciles-del-jurado)
12. [Qué falta confirmar](#12-qué-falta-confirmar)
13. [Mapa de datos: realidad de obra y demo](#13-mapa-de-datos-realidad-de-obra-y-demo)

---

## 1. La idea en 30 segundos

En una obra, cada semana se planifica qué hará cada grupo de trabajadores. Muchas veces el material no llega a tiempo y nadie se entera hasta que el camión no aparece. Ese día los trabajadores quedan sin nada que hacer o se improvisa.

**Reagenda es un agente de IA que, días antes, revisa si los materiales de las próximas actividades van a llegar.** Le pregunta al proveedor, y si algo no va a llegar, le propone al jefe de terreno a qué otro trabajo mover a esa gente. El agente pregunta y propone; **la decisión la toma una persona**.

## 2. Palabras que hay que conocer

| Palabra | Qué significa |
|---|---|
| **Obra** | El lugar donde se está construyendo (por ejemplo, un edificio). |
| **Jefe de terreno** | La persona a cargo del día a día de la obra: decide quién trabaja en qué. |
| **Cuadrilla** | Un grupo de trabajadores que hace una tarea (por ejemplo, 4 personas que instalan tabiques). |
| **Subcontratista** | Una empresa especialista que la constructora contrata para una parte de la obra (tabiques, electricidad, pintura). Muchas veces le pagan por avance: por metro instalado, no por día. |
| **Frente de trabajo** | Una zona donde se puede trabajar (por ejemplo, "piso 5, ala sur"). Si un frente se traba, la cuadrilla se puede mover a otro. |
| **Orden de compra** | El pedido formal que la constructora le hace a un proveedor, con qué material, cuánto y para cuándo. |
| **Bodega** | Donde se guarda el material dentro de la obra. |
| **Plan semanal** | La lista de tareas que la obra se compromete a hacer esa semana. Muchas constructoras chilenas usan un método llamado *Last Planner* para armarlo. |
| **Restricción** | Algo que impide empezar una tarea: falta un plano, falta un permiso o **falta material**. |
| **Plancha de yeso-cartón** | El material con que se hacen muchos muros interiores. Hay una versión resistente a la humedad (RH) que se usa en baños. |

## 3. El problema, contado simple

1. El lunes, el jefe de terreno arma el plan: "el jueves, la cuadrilla de tabiques instala los muros del piso 5".
2. Para eso necesita 120 planchas de yeso-cartón. Compras ya hizo el pedido y el proveedor dijo que llegaban el miércoles.
3. Nadie vuelve a revisar ese pedido. Compras ve muchas órdenes y el jefe de terreno está en mil cosas.
4. El miércoles llegan solo 70 planchas, o no llega nada. Muchas veces el proveedor no avisa antes.
5. El jueves la cuadrilla llega y no tiene con qué trabajar. Se improvisa, se pierde el día o se corre el plazo.

**Por qué duele:**

- Que falte material es una de las causas típicas de no cumplir el plan semanal (lo muestran estudios chilenos sobre Last Planner).
- Una cuadrilla parada es plata perdida: en Chile hay un fallo judicial donde se ordenó pagar la mano de obra perdida por un atraso de materiales.
- El problema no es que falte información. Está todo: el plan, los pedidos y el proveedor que podría confirmar. **Lo que falta es alguien que cruce esa información a tiempo.** Ese es el trabajo del agente.

## 4. Ejemplo práctico: una semana en el Edificio Los Aromos

### Quiénes aparecen (todos ficticios)

| Persona o empresa | Rol | Qué quiere |
|---|---|---|
| **Carla** | Jefa de terreno de la obra | Que ninguna cuadrilla quede parada y cumplir el plan. |
| **Pedro** | Encargado de compras, en la oficina central | Que los pedidos lleguen sin tener que perseguir a cada proveedor. |
| **Tabiques Norte** | Subcontratista de tabiques, con una cuadrilla de 4 personas | Trabajar todos los días, porque le pagan por metro instalado. |
| **Proveedor A** | Vende las planchas de yeso-cartón | Cumplir, aunque a veces le falta stock. |
| **Reagenda** | El agente | Detectar a tiempo lo que no va a llegar y proponer qué hacer. |

### Lo que pasa, día por día

**Lunes, 8:00. El agente revisa lo que viene.**
Reagenda lee el plan de las próximas dos semanas. Ve que el jueves la cuadrilla de Tabiques Norte instala muros en el piso 5 (alas norte y sur) y que eso necesita 120 planchas RH de la orden de compra OC-1043. El proveedor no ha confirmado el despacho.

**Lunes, 8:05. Pregunta solo.**
Le escribe al Proveedor A: *"Hola, ¿nos confirman la entrega de la OC-1043 (120 planchas RH) para este miércoles?"*. Preguntar no tiene riesgo, así que lo hace sin pedir permiso.

**Lunes, 15:00. El proveedor responde.**
*"Tenemos 70 planchas para el miércoles. Las otras 50 llegan el próximo lunes."*
El agente entiende que **el despacho del miércoles trae 70 y el plan necesita 120**. Que una orden llegue en varios despachos es normal; el problema es que este no alcanza para lo que viene.

**Lunes, 15:02. Calcula el impacto.**

| Frente | Planchas que necesita | ¿Alcanza con 70? |
|---|---|---|
| Piso 5, ala norte | 65 | Sí |
| Piso 5, ala sur | 55 | No: faltan 50 hasta el lunes |

Conclusión: el jueves la cuadrilla puede trabajar en el ala norte, pero **el viernes se queda sin material** para el ala sur.

**Lunes, 15:03. Busca otro trabajo para el viernes.**
Revisa la bodega y el plan. Encuentra que los muros del piso 4, ala norte, están en el plan de la semana siguiente, usan planchas normales (no RH) y figuran como liberados. Hay 80 planchas normales en bodega. Es el mismo trabajo que ya hace la cuadrilla: solo se adelanta un frente de la misma especialidad.

**Lunes, 15:05. Le propone a Carla.**

> **OC-1043 llegará incompleta (70 de 120). El viernes la cuadrilla de Tabiques Norte no tendrá material para el piso 5, ala sur.**
>
> | Opción | Qué pasa | Costo extra | Efecto en plazo |
> |---|---|---|---|
> | **1 (recomendada)** | Jueves: piso 5 norte. Viernes: adelantar muros piso 4 norte con material de bodega. Lunes: piso 5 sur, cuando llegue el resto. | $0 | Piso 5 sur se corre del viernes al lunes (1 día hábil); nadie queda parado. |
> | 2 | Pedir 50 planchas al Proveedor B (ya aprobado, mismo material). Si fuera otro material, necesitaría aprobación de arquitectura o de la ITO. | Flete urgente, falta cotizar. | Sin atraso, si el Proveedor B cumple. |
> | 3 | No hacer nada. | Cuadrilla parada el viernes. | Piso 5 sur se corre igual. |
>
> [Aprobar opción 1] [Elegir otra] [Corregir]

**Lunes, 15:20. Carla corrige.**
Carla sabe algo que el sistema no sabe: *"Los muros del piso 4 no se pueden adelantar. Los eléctricos todavía no pasan las canalizaciones."*
El agente registra esa nueva restricción ("piso 4 norte, muros: falta electricidad") y busca otra opción: muros del piso 6, ala norte, que también usan planchas normales y están liberados.

**Lunes, 15:22. Nueva propuesta, Carla aprueba.**
Viernes: piso 6 norte. Carla aprueba.

**Lunes, 15:23. El agente hace lo que tiene permitido.**

- Le propone a Tabiques Norte el cambio para el viernes (mensaje que Carla ya aprobó). El supervisor de Tabiques Norte lo confirma por chat; si no confirma, el agente se lo informa a Carla. La constructora coordina la secuencia de frentes, pero no da órdenes directas a la cuadrilla de otra empresa (Ley 20.123, ver [14](../14-mentoria-reagenda-y-eett.md#validación-de-las-decisiones-sobre-cargos-y-roles)).
- Le avisa a Pedro que la OC-1043 llegará incompleta y que el resto quedó comprometido para el lunes.
- Deja registro: qué detectó, qué propuso, qué corrigió Carla y qué se decidió.
- **No modifica el plan oficial ni compra nada.** Eso lo hace una persona.

**Domingo en la noche. Vuelve a revisar.**
Antes del lunes le pregunta al Proveedor A si las 50 planchas siguen confirmadas. Si no, el ciclo parte de nuevo.

### Quién sabe qué, en cada momento

| Momento | Carla (jefa de terreno) | Pedro (compras) | Tabiques Norte | Reagenda |
|---|---|---|---|---|
| Lunes 8:00 | Cree que el miércoles llega todo. | Cree que el miércoles llega todo. | Cree que el jueves y viernes trabaja en piso 5. | Ve que el proveedor no ha confirmado. |
| Lunes 15:00 | No sabe nada aún. | No sabe nada aún. | No sabe nada aún. | Sabe que llegan 70 de 120. |
| Lunes 15:05 | Recibe la alerta y las opciones. | No sabe nada aún. | No sabe nada aún. | Propone mover la cuadrilla. |
| Lunes 15:20 | Sabe que piso 4 no está listo (el agente no lo sabía). | No sabe nada aún. | No sabe nada aún. | Aprende la restricción y re-propone. |
| Lunes 15:23 | Aprobó el cambio. | Sabe del parcial y del resto el lunes. | Confirma que el viernes va a piso 6. | Registró todo. |

**Sin el agente:** todos se enteran el miércoles cuando llega el camión, o el jueves cuando la cuadrilla no tiene con qué trabajar.
**Con el agente:** se enteran el lunes, con tres días de margen y una propuesta lista.

## 5. Cómo funciona por dentro

### El ciclo

```
Todos los días (o cuando llega un mensaje)
        │
        ▼
1. Lee el plan de las próximas 2 semanas
        │   actividades, frentes, cuadrillas, materiales que necesita cada una
        ▼
2. Cruza con órdenes de compra y bodega
        │   ¿qué material falta? ¿quién lo trae? ¿está confirmado?
        ▼
3. Pregunta al proveedor (solo)  ◄──── la respuesta llega por correo o WhatsApp
        │
        ▼
4. Entiende la respuesta (IA)
        │   "llegan 70, el resto el lunes" → el despacho no alcanza: 70 de 120
        ▼
5. Calcula el impacto (reglas en código)
        │   qué frentes quedan sin material y qué días
        ▼
6. Busca alternativas (reglas en código)
        │   otros frentes liberados con material disponible para esa cuadrilla
        ▼
7. Propone a la persona responsable  ──► se detiene y espera
        │
        ▼
8. La persona aprueba, elige otra opción o corrige
        │   las correcciones quedan como nuevas restricciones
        ▼
9. Coordina con los involucrados (el subcontratista confirma) y deja registro
```

### Cómo conversa

Un solo bot (Telegram en la demo, WhatsApp o correo en una empresa) con un chat por persona:

| Chat | Para qué |
|---|---|
| Jefa de terreno | Recibe la alerta con botones **Aprobar**, **Ver otras opciones** y **Corregir**. Si corrige, escribe con sus palabras ("el piso 4 no está listo") y el agente vuelve a proponer. |
| Capataz del subcontratista | El agente le escribe solo cuando necesita algo de él. Recibe la propuesta ya aprobada por la jefa y la confirma o la rechaza. El agente no le da órdenes: la cuadrilla responde a su propia empresa. |
| Proveedor | Responde si el despacho llega completo y cuándo. En la demo responde un integrante del equipo o alguien del jurado. |

Cada mensaje se guarda tal cual (texto, quién y cuándo) antes de interpretarlo. La pantalla web muestra la misma alerta y el mismo registro. Dónde va cada cuadrilla sale del plan semanal que arma la jefa de terreno. Si el plan no lo dice, el agente le pregunta al supervisor antes de proponer y, mientras tanto, la marca "por confirmar", nunca libre.

### Qué hace la IA y qué hace el código

Esta separación es una decisión técnica que hay que explicar al jurado:

| Parte | Quién lo hace | Por qué |
|---|---|---|
| Entender el mensaje del proveedor ("tenemos 70, el resto el lunes") | **IA** (modelo de lenguaje con salida estructurada) | Los proveedores escriben como quieren; eso solo lo entiende bien una IA. |
| Redactar mensajes al proveedor, al jefe de terreno y al subcontratista | **IA** | Que suene natural y claro. |
| Leer la EETT (especificaciones técnicas) y sacar, por partida, el material, el proveedor y sus reglas (por ejemplo, "despacho por partida completa" o "cambiar de material requiere aprobación") | **IA**, revisada por una persona | La EETT es texto libre y distinta en cada obra. La IA propone la extracción; la oficina técnica la confirma una vez antes de que el código use esas reglas. |
| Calcular cuántas planchas necesita cada frente y si alcanzan | **Código** (reglas) | Los números tienen que ser exactos y auditables. La IA no hace cuentas. |
| Decidir qué frentes alternativos sirven | **Código** (reglas) | Tiene que respetar restricciones: material, cuadrilla y frente liberado. |
| Decidir qué se hace | **Persona** | Mover gente o comprar tiene consecuencias reales. |

## 6. Las 5 preguntas del agente

Son obligatorias en esta hackathon. El jurado las va a preguntar.

| Pregunta | Respuesta |
|---|---|
| **¿Quién es su dueño?** | El jefe de terreno de la obra. Compras recibe avisos, pero no es el dueño. |
| **¿Cuándo actúa?** | Todos los días en la mañana revisa las próximas 2 semanas. También cuando llega una respuesta de un proveedor. |
| **¿Hasta dónde llega solo?** | Pregunta a proveedores, entiende respuestas, calcula el impacto y propone opciones. **No compra, no cambia el plan oficial y no mueve cuadrillas**: eso lo aprueba una persona. Tampoco da órdenes a personal de un subcontratista: le propone el cambio y su empresa lo confirma. |
| **¿Cómo se corrige?** | El jefe de terreno puede rechazar o corregir cada propuesta. Lo que corrige queda como regla nueva (ejemplo: "piso 4 sin electricidad"). Cada cálculo muestra de dónde salió. |
| **¿Qué necesita para funcionar en una empresa real?** | El plan de obra (planilla o software de planificación), las órdenes de compra (por ejemplo, desde iConstruye o el ERP), el inventario de bodega, los materiales por actividad (salen del presupuesto) y un canal para hablar con proveedores (correo o WhatsApp). |

## 7. Quién más hace algo parecido y por qué nosotros

| Referente (empresa real) | País | Qué hace | Qué no hace |
|---|---|---|---|
| BorK | Chile | Sigue órdenes de compra, pide confirmaciones al proveedor por correo y WhatsApp y escala desviaciones. | No es específico de construcción. |
| Outbuild, Plannit | Chile | Planificación, coordinación de obra y seguimiento de restricciones. | Cubren coordinar plan y terreno; no revisamos si resuelven un despacho insuficiente frente por frente. |
| iConstruye | Chile | Plataforma de compras de muchas constructoras. | No encontramos alertas de atraso ni conexión con actividades. |
| project44 | EE. UU. | Agente que resuelve contenedores retrasados. | Es logística marítima, no obra. |
| delegAIte | EE. UU. | Ficha de un agente que vincula pedidos con el cronograma. | No muestra clientes ni casos. |
| Schüttflix | Alemania | Pedidos y logística de áridos a obra. | No conecta con el plan. |
| Aespada | Singapur | Agenda y sigue entregas a obra. | No propone qué hacer con la cuadrilla. |

**Nuestra diferencia (hipótesis por validar):** ya existen herramientas que siguen pedidos y que conectan planificación con restricciones, así que no decimos que nadie lo haga. **Reagenda resuelve una excepción concreta: un despacho que no alcanza para lo que el plan necesita, con una alternativa que el agente comprueba que se puede ejecutar** (material libre, trabajo previo terminado, cuadrilla apta y frente liberado), encima de las herramientas que la obra ya usa. Ver [Priorización](../13-priorizacion-bim-y-nuevas-oportunidades.md).

Detalle y fuentes: [07 · Validación de Reagenda](../07-validacion-reagenda.md).

## 8. Qué construimos en la hackathon

**Ajuste propuesto tras la [mentoría del 18 de diciembre](../14-mentoria-reagenda.md).** Antes de buscar una orden de compra, identificar quién ejecuta la partida, quién suministra y quién responde por el plazo. Probar dos casos en la demo. En el primero, la constructora aporta materiales y una corrección de la cubicación cambia el faltante previsto. En el segundo, el subcontratista aporta materiales y cambia la fecha de entrega de una sala terminada. El agente explica el impacto y solicita aprobación antes de modificar el plan.

### Sí construimos

| Pieza | Qué es | Datos |
|---|---|---|
| Plan de obra | Planilla con actividades, frente, cuadrilla, fecha y material por actividad. | Sintéticos (inventados por nosotros). |
| Órdenes de compra y bodega | Planilla con pedidos, proveedor, fecha comprometida y stock. | Sintéticos. |
| Canal con proveedores | Correo o WhatsApp de prueba. Un integrante hace de proveedor y responde en vivo. | Mensajes reales escritos en el momento. |
| El agente | Revisa, pregunta, entiende, calcula y propone. | — |
| Bandeja del jefe de terreno | Pantalla con alertas, opciones y botones aprobar, elegir otra o corregir. | — |
| Registro | Historial de qué se detectó, qué se propuso y qué se decidió. | — |
| EETT de ejemplo (opcional) | Solo si el ciclo principal ya funciona: 2 a 3 páginas de especificaciones que la IA lee para sacar las reglas de cada material. | Sintética, con la estructura de una EETT real. Nunca un documento real de una obra. |

### No construimos

ERP, conexión real con iConstruye, compras reales, optimización de todo el cronograma, app móvil ni BIM. Lo decimos en el pitch: "en una empresa real se conecta a X; aquí lo simulamos con una planilla".

### Stack sugerido (a decidir con el equipo)

Propuesta del 18 de diciembre, pendiente de confirmar por el equipo: monorepo pnpm + Turborepo con Next.js y TypeScript, Prisma + SQLite, el SDK de Anthropic con salida estructurada validada con Zod, y un bot de Telegram como canal de prueba. Detalle y diagrama en [arquitectura.html](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/arquitectura.html).

## 9. La demo

La regla más importante: **la respuesta del proveedor se escribe en vivo**, no está precargada. Así el jurado ve que el agente entiende un mensaje nuevo.

1. Pantalla: plan de la semana del Edificio Los Aromos (ficticio). Todo en verde.
2. Apretamos "revisar ahora". El agente detecta que la OC-1043 no está confirmada y le escribe al proveedor.
3. **Un integrante, en su celular, responde como proveedor**: "Tenemos 70, el resto el lunes". *(Mejor aún: le pedimos a alguien del jurado que escriba la respuesta.)*
4. El agente ve que el despacho no alcanza, marca el viernes en rojo y propone 3 opciones.
5. La jefa de terreno corrige: "piso 4 no está listo". El agente re-propone piso 6.
6. Se aprueba. El subcontratista confirma por chat y compras recibe el aviso. Se muestra el registro.

## 10. Guion del pitch (3 minutos)

> La duración oficial no está confirmada (ver [CONTEXT.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/CONTEXT.md)). Este guion es para ensayar y ajustar.

| Tiempo | Qué decimos | Qué se ve |
|---|---|---|
| 0:00 a 0:30 | **Problema.** "Jueves, 8 de la mañana. Llegan 4 trabajadores a instalar muros en el piso 5. No hay planchas. El proveedor mandó la mitad y nadie se enteró. Esto pasa todas las semanas en obras de Chile: la falta de material es una de las causas típicas de no cumplir el plan." | Foto o dibujo simple de la obra. |
| 0:30 a 0:50 | **La idea.** "La información estaba: el plan, el pedido y el proveedor. Nadie la cruzó a tiempo. Reagenda es un agente que lo hace todos los días." | Nombre y frase de una línea. |
| 0:50 a 2:10 | **Demo en vivo** (pasos 2 a 6 de la sección 9). | La aplicación. |
| 2:10 a 2:35 | **Las 5 preguntas.** "Su dueño es el jefe de terreno. Actúa cada mañana. Pregunta y propone solo, pero no compra ni cambia el plan. Se corrige con cada decisión. En una empresa real se conecta al plan, a las compras y al WhatsApp con proveedores." | Tabla de las 5 preguntas. |
| 2:35 a 2:50 | **Por qué nosotros.** "Hay buenas herramientas para seguir pedidos y planificar. Reagenda se ocupa del momento en que un despacho no alcanza para lo que el plan necesita: comprueba qué frente se puede ejecutar de verdad y se lo propone al jefe de terreno." | Tabla de competencia, corta. |
| 2:50 a 3:00 | **Cierre.** "Para un piloto necesitamos una obra, su plan y sus pedidos. En dos semanas sabemos cuántos días de cuadrilla parada evitamos." | Contacto del equipo. |

## 11. Preguntas difíciles del jurado

| Pregunta probable | Cómo respondemos |
|---|---|
| "¿Esto no lo hace ya BorK o iConstruye?" | BorK pide confirmaciones al proveedor, iConstruye maneja las compras y Outbuild o Plannit coordinan el plan. Reagenda no los reemplaza: se conecta a ellos y resuelve la excepción de un despacho que no alcanza, comprobando que la alternativa se puede ejecutar. |
| "¿Y si el proveedor no responde?" | Eso ya es información: si a 48 horas de la actividad no hay confirmación, el agente marca la actividad en riesgo y avisa. |
| "¿Y si la IA entiende mal el mensaje?" | La IA solo interpreta texto. Los cálculos los hace código. Y nada se ejecuta sin que una persona apruebe viendo el mensaje original. |
| "¿Cómo sabe qué material necesita cada actividad?" | En la demo, de una planilla. En una empresa real, del presupuesto de la obra, que ya tiene las cantidades por partida. |
| "¿Quién paga si se equivoca?" | El agente no toma decisiones con costo: solo propone. La responsabilidad queda en quien aprueba, con todo registrado. |
| "¿Cuánto ahorra?" | No lo inventamos: lo medimos en un piloto (días de cuadrilla parada antes y después). En la demo mostramos un ejemplo ficticio con sus supuestos. |

## 12. Qué falta confirmar

Esto se pregunta a los mentores **antes** de escribir código. Si las respuestas no calzan, cambiamos de idea (ver [IDEAS.md](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/IDEAS.md)).

| # | Pregunta | Si la respuesta es mala |
|---|---|---|
| 1 | Cuando no llega material, ¿mueven la cuadrilla o buscan otro proveedor? | Si siempre compran a otro, la propuesta del agente cambia. |
| 2 | ¿Quién paga la cuadrilla parada? | Cambia a quién le duele y cómo se cuenta el impacto en el pitch. |
| 3 | ¿El proveedor avisa de los atrasos? | Si siempre avisa a tiempo, el problema es menor. |
| 4 | ¿Alguien revisa contra el plan si el material llegará? | Si ya lo hace un sistema, la idea no se sostiene. |
| 5 | ¿Usan BorK, iConstruye u otra herramienta? | Ver si ya está resuelto en su empresa. |

## 13. Mapa de datos: realidad de obra y demo

**Análisis del 18 de diciembre de 2026.** El agente necesita una fotografía fechada de la obra, con fuentes y responsables. Ningún archivo aislado —Gantt, presupuesto o BIM— contiene toda esa realidad. El diseño debe reconocer lo que está confirmado, lo que fue informado por alguien y lo que todavía se desconoce.

Este mapa es una propuesta de diseño basada en las entrevistas resumidas en los PDF de validación del equipo y en [13 · Investigación y priorización](../13-priorizacion-bim-y-nuevas-oportunidades.md). **No se ha comprobado que una empresa tenga todos estos datos estructurados ni que sus plataformas ofrezcan acceso por API.** Los datos sintéticos sirven para demostrar el flujo; no validan por sí solos disponibilidad de datos, resultados económicos o funcionamiento en una obra real.

### 13.1 Qué debe saber para recomendar una alternativa ejecutable

| Conjunto | Campos mínimos y pregunta que resuelve | Fuente y responsable a validar | Obtención para demo / simulación posible |
|---|---|---|---|
| **Obra, calendario y frentes** | Obra, nivel, zona, recinto, turnos, días laborables y fechas de corte. ¿Dónde y cuándo se puede trabajar? | Plan y jefe de terreno. | Archivo sintético de una obra y tres frentes; no requiere direcciones ni personas reales. |
| **Plan vigente y línea base** | ID de actividad, frente, especialidad, inicio, término, duración restante, estado y versión. ¿Qué está comprometido y qué cambió? | Excel/Project/exportado de planificación; planificador. | CSV sintético; guardar versión original y versión propuesta. |
| **Dependencias y avance verificado** | Predecesora, condición de término, cantidad ejecutada y aceptada, fecha de medición y fuente. ¿Está terminado el trabajo previo? | Terreno, oficina técnica y calidad. | Estados sintéticos actualizables. Un porcentaje genérico no basta para liberar un frente. |
| **Requerimientos por actividad** | Actividad, material/SKU aprobado, cantidad pendiente, unidad, fecha de necesidad, regla de consumo y pérdidas consideradas. ¿Cuánto falta y para cuándo? | Presupuesto, cubicaciones y plan detallado; oficina técnica. | Tabla sintética validada con un profesional. El presupuesto total debe distribuirse por frente y fecha; no asumir que ya está desglosado. |
| **Catálogo técnico y equivalencias** | Código, dimensiones/tipo, unidad comercial, conversiones y sustitutos autorizados para esa actividad. ¿Es el material correcto? | Especificaciones técnicas (EETT) y fichas aprobadas; oficina técnica/mandante según facultades. La EETT trae material, marca, proveedor y reglas por partida, pero no cantidades ([14](../14-mentoria-reagenda-y-eett.md)). | Dos materiales ficticios y regla explícita de no sustitución. Una ficha pública puede ilustrar propiedades, pero no demuestra aprobación en la obra. |
| **Inventario y reservas** | Material, bodega/frente, stock utilizable, reservas, cuarentena/daño y movimientos pendientes. ¿Qué cantidad queda realmente libre? | Bodega/ERP y bodeguero. | API simulada de stock y reservas, con un material reservado para otra actividad. No usar stock total como disponible. |
| **OC y despachos** | OC y línea, material, quién compra (constructora o subcontratista), cantidad pedida, recibida y pendiente, despachos programados (fecha y cantidad), destino y proveedor. Si compra el subcontratista, el agente le pregunta a él. ¿Qué entrega cubre qué necesidad? | Compras/ERP y recepción de bodega. | OC y líneas sintéticas. Modelar varios despachos de una misma línea. |
| **Confirmaciones y recepción** | Cantidad/fecha por despacho, mensaje original, emisor, momento y estado: informado, confirmado, despachado o recibido. ¿Qué tan firme es la disponibilidad? | Proveedor, transportista y recepción; compras/bodega. | Un integrante responde en vivo por canal de prueba. API simulada para despacho y recepción. Confirmar fecha no equivale a recibir material. |
| **Asignación de material** | Línea de OC o stock → actividad/frente → cantidad y fecha. ¿Qué actividades compiten por la misma entrega? | Cruce de compras, bodega y planificación. | Tabla explícita sintética; es uno de los vínculos más importantes y más difíciles de conseguir en un piloto. |
| **Cuadrillas y equipos** | Especialidad habilitada, capacidad por turno, disponibilidad, asignaciones, ubicación, equipos requeridos y restricciones de traslado. ¿Puede ese equipo ejecutar la alternativa? | Jefe de terreno y subcontratistas. | Identificadores ficticios de cuadrillas, sin nómina personal. Capacidad asumida y visible, sin presentarla como rendimiento medido. |
| **Liberación del frente** | Acceso, trabajo previo, inspección, permiso interno, diseño vigente y aprobación requerida; estado, evidencia, responsable y vencimiento. ¿Existe algún bloqueo? | Terreno, calidad, prevención y oficina técnica. | Catálogo sintético de cinco restricciones. Estado ausente = por confirmar, nunca libre. |
| **Ocupación y compatibilidad** | Frentes ocupados, interferencias entre especialidades, espacio de acopio, acceso y equipos compartidos. ¿La alternativa genera otro conflicto? | Coordinación diaria y subcontratistas. | Una incompatibilidad explícita en la demo; no intentar deducir toda la seguridad constructiva desde geometría. |
| **Facultades y límites contractuales** | Quién propone/aprueba, qué cuadrilla puede trasladarse, contratos afectados, turnos permitidos y cambios que requieren autorización adicional. | Administración contractual y jefe de terreno. | Roles ficticios y matriz simple de permisos. No inventar una facultad legal o contractual para una empresa real. |
| **Comunicaciones y decisiones** | Evento, destinatario autorizado, propuesta, versión de datos, aprobación/rechazo/corrección y constancia de notificación. ¿Qué se decidió y quién se enteró? | Registro del agente y responsables del proceso. | Mensajes de prueba y persistencia real del historial; sin contactar proveedores reales. |
| **BIM, opcional** | ID de elemento, revisión, nivel/recinto, cantidades revisadas y correspondencia con actividad/material. ¿A qué elementos pertenece el impacto? | Coordinador BIM y oficina técnica. | IFC autorizado o modelo sintético; alternativamente exportado CSV marcado como tal. No presentar un CSV manual como integración BIM ya construida. |
| **Costos y efecto en hitos, opcional** | Tarifas aplicables, movilización, horas extra, duraciones, holguras, hitos y cláusulas verificadas. ¿Cuál es el efecto económico o contractual? | Costos, planificación y contratos. | Supuestos sintéticos visibles. Si no hay red completa de dependencias, informar impacto local; no calcular atraso total ni ahorro garantizado. |

### 13.2 Qué podemos obtener y qué podemos inventar

**Datos propios de una obra:** plan, OC, stock/reservas, avance, cuadrillas, liberaciones, restricciones y reglas contractuales. No son públicos. Se pueden pedir exportados pequeños y anonimizados a una empresa que autorice su uso. Para la primera validación basta revisar un caso histórico acompañado por el profesional; no necesitamos conectar su ERP. Pedir estos archivos no garantiza que estén disponibles ni suficientemente relacionados.

**Datos públicos auxiliares:** fichas técnicas, ejemplos de formatos, modelos con licencia adecuada y calendarios públicos verificables. Ayudan a representar materiales o estructuras de datos. No permiten conocer stock real, aprobación de una marca, estado de una inspección ni disponibilidad de una cuadrilla. No se ha seleccionado ni auditado un dataset público que contenga todo el flujo de Reagenda.

**Datos sintéticos recomendados para la hackathon:** obra, frentes, actividades, cantidades, dependencias, OC, entregas, inventario, reservas y restricciones. Los inventamos de forma coherente y un profesional revisa sus supuestos. La respuesta nueva del proveedor y las decisiones humanas ocurren en vivo dentro de ese escenario ficticio.

**Datos que el agente nunca debe completar como hechos:** stock desconocido, fecha no confirmada, aprobación faltante, sustitución técnica, rendimiento de cuadrilla o permiso de traslado. Puede proponer un supuesto claramente etiquetado para explorar un escenario; no usarlo para presentar una alternativa como confirmada.

### 13.3 Fotografía mínima para construir en 40 horas

Una obra, una especialidad, tres frentes, una cuadrilla, dos materiales y una OC con un despacho que no alcanza. Para cada actividad deben existir requerimientos, dependencias, restricciones y disponibilidad de recursos. Para cada cantidad debe existir unidad, origen y asignación.

**Archivos de entrada sugeridos:** `activities.csv`, `material_requirements.csv`, `purchase_order_lines.csv`, `deliveries.csv`, `inventory.csv`, `reservations.csv`, `crew_assignments.csv`, `constraints.csv` y `approvers.csv`. Son contratos de datos propuestos, no archivos ya implementados. El mapeo entre plan, OC y materiales debe revisarse: coincidir en el nombre escrito no basta para identificar el mismo producto.

Para un primer corte basta calcular faltantes y escalar. Las alternativas de secuencia se incorporan solo cuando se dispone de dependencias, recursos y liberaciones. Los cálculos económicos y la ruta crítica quedan condicionados a datos adicionales.

### 13.4 APIs simuladas propuestas

Estos endpoints son un diseño para una integración de prueba; **no son APIs existentes de iConstruye, SAP, Project, WhatsApp ni de otro proveedor, y todavía no están construidos**.

| Endpoint de prueba | Qué representa | Variaciones que debe permitir |
|---|---|---|
| `GET /mock/activities?projectId=...` | Exportado del plan vigente. | Dependencia pendiente, actividad terminada y versión nueva. |
| `GET /mock/material-requirements?activityId=...` | Necesidades revisadas por frente. | Unidad incompatible o cantidad sin revisar. |
| `GET /mock/inventory?materialId=...` | Existencias y reservas. | Stock reservado o en cuarentena. |
| `GET /mock/purchase-orders/{id}` | OC, líneas y despachos. | Entrega parcial, cambio de fecha y recepción incompleta. |
| `POST /mock/supplier-events` | Novedad de proveedor, con texto original e ID de evento. | Respuesta ambigua, duplicada o fuera de orden. |
| `GET /mock/constraints?frontId=...` | Restricciones y evidencia. | Inspección pendiente, rechazo o liberación vencida. |
| `GET /mock/crews?date=...` | Disponibilidad y capacidades. | Cuadrilla ocupada o especialidad incompatible. |

La importación, interpretación, cálculo, aprobación, notificación de prueba y persistencia del agente sí deben funcionar. Lo simulado es el sistema externo y sus datos. Mostrar en la interfaz el origen sintético; declarar conectores pendientes para un piloto.

### 13.5 Reglas de integridad y actualización

- Identificar todo por IDs estables: obra, frente, actividad, material, OC/línea, despacho, cuadrilla y evidencia. Registrar unidades y conversiones revisadas.
- Conservar `source`, `sourceRecordId`, `observedAt`, `receivedAt`, `validUntil` cuando aplique, `revision`, `reportedBy` y `verificationStatus`. La certeza de extracción del modelo no equivale a certeza del hecho informado.
- Distinguir cero de desconocido y fecha solicitada de fecha confirmada. Guardar la frase original al interpretar «el lunes» y pedir aclaración si la fecha o el contexto son ambiguos.
- Evitar doble conteo: recibido y pendiente son estados del mismo suministro; una reserva no puede financiar dos alternativas aprobadas. Una propuesta tentativa no equivale a una reserva efectiva.
- Procesar cada evento una sola vez; un mensaje antiguo no debe sobrescribir silenciosamente una confirmación más reciente.
- Configurar con cada responsable qué fuente gobierna cada dato. Ante contradicción, mostrar ambas versiones y escalar: no existe una prioridad universal entre correo, planilla, BIM y ERP.
- Aprobar sobre una versión de datos. Si cambia stock, recepción o liberación, volver a verificar antes de comunicar el plan aprobado.

### 13.6 Prueba de coherencia del escenario

Si la actividad A requiere 65 unidades y B requiere 55, ambas necesitan 120. Una entrega de 70 permite asignar 65 a A y deja 5 para B: su faltante es 50. Si esas 70 ya incluyen 20 reservadas para otra actividad, hay solo 50 libres y A también queda corta. Las reservas se aplican según el inventario concreto: no se descuentan de una entrega futura que todavía no forma parte de ese stock.

La actividad C solo puede recomendarse cuando tiene material libre suficiente, trabajo previo terminado, cuadrilla apta y disponible y frente liberado. Si cualquiera está desconocido, el resultado es **«alternativa por confirmar»**, acompañado de una solicitud al responsable. Esta distinción debe verse en la demo.

### 13.7 Lo que falta validar en terreno

La existencia de abastecimiento parcial y recuperación mediante otras partidas tiene respaldo testimonial. La disponibilidad estructurada de todos estos datos, su vigencia y el costo de mantenerlos unidos siguen siendo hipótesis. Pedir al mentor un último caso real y recorrer el mapa con él: qué existía, dónde estaba, quién lo actualizaba, cuándo se supo y qué información faltó para decidir. Medir ese trabajo de preparación forma parte de validar el producto.
