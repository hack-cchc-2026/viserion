# Hackathon de construcción — Cómo trabajamos hoy

**A las 15:30 queremos mostrar un caso completo.** Una persona recibe información, el agente la procesa y el usuario puede tomar una acción concreta. A las **18:30** cerramos funcionalidades.

## 1. Acordemos qué vamos a demostrar

**09:45–10:15** — Abrimos un único tablero. Elegimos quién facilita y quién anota. La persona que facilita controla el tiempo y mantiene una sola pregunta en discusión.

| Hora  | Dinámica                                                                                                 | Qué dejamos escrito                                   |
| ----- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 09:45 | Cada uno completa la frase de abajo en silencio. Leemos las cinco versiones y votamos si difieren.       | Un usuario y un problema                              |
| 09:50 | Por turnos, contamos cómo se resuelve hoy el problema elegido. Sigan la ronda de siete minutos de abajo. | Un relato de tres pasos y una pregunta para el mentor |
| 09:57 | Dibujamos tres escenas. ¿Qué entra? ¿Qué hace el agente? ¿Qué decide la persona?                         | Guion de la demo                                      |
| 10:05 | ¿Qué debe funcionar en vivo? ¿Qué podemos simular y explicar? ¿Qué queda fuera?                          | Límites del prototipo                                 |
| 10:10 | Cada uno dice qué entregará, a quién, a qué hora y qué necesita para hacerlo.                            | Compromisos y dependencias                            |

> Cuando ocurre **[situación]**, **[persona]** necesita **[acción]**. Hoy **[obstáculo]** provoca **[consecuencia]**. En la demo veremos **[resultado observable]**.

### 09:50–09:57 — ¿Qué pasa hoy en la obra?

**Seba inicia el cronómetro y lee en voz alta**

> Tomemos el caso que elegimos a las 09:45. ¿Qué pasó la última vez que alguien tuvo este problema? Vamos a contarlo paso a paso. A las 09:57 vemos cómo podría ayudar el agente.

Si nadie conoce un caso real, usen uno hipotético y márquenlo como tal. Cada persona guía su pregunta durante un minuto. Quien conozca la respuesta aporta el dato. Mike anota en el tablero y marca con **?** lo que falta confirmar.

| Hora | Quién guía | Qué hace durante su minuto |
|---|---|---|
| 09:50 | **Vichi** | Cuenta qué ocurrió, a quién le pasó y qué necesitaba hacer esa persona. |
| 09:51 | **Nico** | Identifica el primer aviso o documento. ¿Quién lo envió, quién lo recibió y qué decía? |
| 09:52 | **Mike** | Dibuja el recorrido. ¿Qué hizo quien recibió el aviso? ¿A quién se lo pasó después? |
| 09:53 | **Seba** | Marca dónde se frenó el trabajo. ¿Quién quedó esperando qué y qué consecuencia tuvo? |
| 09:54 | **Oscar** | Identifica la decisión pendiente. ¿Quién podía tomarla? ¿Qué dato necesitaba y cómo sabemos que lo tenía? |

**09:55–09:57 — Cierre entre todos.** Mike lee el recorrido. Cada uno corrige solo errores que cambien el caso. Entre las dudas marcadas con **?**, elijan la que más cambiaría la demo si estuvieran equivocados. Vichi la convierte en una pregunta para el mentor y anota cuándo la hará.

**Ejemplo hipotético de lo que queda en el tablero**

- **Recorrido** — El proveedor avisa por WhatsApp que el acero llegará tarde → el bodeguero reenvía el aviso al jefe de obra → la cuadrilla queda esperando instrucciones para cambiar de tarea.
- **Duda** — ¿El jefe de obra puede reasignar a la cuadrilla por su cuenta?
- **Pregunta de Vichi al mentor** — «La última vez que se atrasó una entrega, ¿quién decidió qué hacía la cuadrilla y cómo se lo comunicó?».

A las **09:57**, señalen el paso que quieren mejorar y dibujen cómo cambiaría con su solución.

**Si la conversación se dispersa**, preguntamos «¿Qué decisión cambia esta duda?».

- **Bloquea el trabajo** → Lo resolvemos ahora entre los involucrados.
- **Puede invalidar el caso** → Anotamos el supuesto, quién lo valida y antes de qué hora. Vichi lleva las dudas de dominio al mentor.
- **Puede esperar** → Lo anotamos para después y retomamos la pregunta original.

## 2. Diseñemos el mismo caso antes de separarnos

**10:15–10:45** — Completamos esta tabla con un ejemplo concreto. Usamos la misma entrada y la misma respuesta esperada en datos, IA, backend, interfaz y pitch.

| Escena | Qué debe ocurrir | Qué verá el jurado | Quién lo prepara |
|---|---|---|---|
| Entrada | [El usuario aporta…] | [Mensaje, archivo o registro] | Nico y Mike |
| Procesamiento | [El agente detecta…] | [Resultado y evidencia] | Oscar y Seba |
| Acción | [La persona decide…] | [Cambio visible tras actuar] | Mike y Vichi |

- [ ] Nico comparte el ejemplo. Vichi y Oscar acuerdan qué respuesta sería correcta y qué hacer si falta información.
- [ ] Mike, Seba y Oscar acuerdan los campos de entrada y salida. Mike puede avanzar con la respuesta de ejemplo mientras Seba conecta el agente.
- [ ] Vichi confirma los criterios de evaluación, el plazo de entrega y la duración del pitch. Empieza el guion en paralelo.

## 3. Construyamos y probemos juntos

Cada tarea va en el mismo tablero. La movemos de **Pendiente** a **En curso**, **Bloqueada** o **Verificada**. Quien recibe la entrega la prueba con el caso acordado antes de marcarla como verificada.

| Entrega | Responsable | La prueba | Hora | Estado |
|---|---|---|---|---|
| Ejemplo de entrada | Nico | Oscar | 10:45 | Pendiente |
| [Siguiente entrega] | [Nombre] | [Nombre] | [Hora] | Pendiente |

| Hora | Hito | Cómo comprobamos el avance |
|---|---|---|
| 10:45 | Trabajo en paralelo | Cada persona conoce su próxima entrega y sabe a quién pedir ayuda. |
| 12:30 | Primera integración | Mike y Seba muestran el recorrido completo con una respuesta simulada. |
| 13:30–14:15 | Almuerzo | Dejamos anotado el próximo paso antes de salir. |
| **15:30** | **Prueba de punta a punta** | Nico carga el caso. Oscar y Seba verifican que el agente responda. Mike muestra el resultado y Vichi comprueba que permita actuar. |
| 17:00 | Recorte de alcance | Vichi comparte lo validado con el mentor. Decidimos qué corregir y qué sacar. |
| **18:30** | **Cierre de funcionalidades** | Solo corregimos fallos y preparamos la presentación. Nico restablece los datos y Seba graba la demo de respaldo. |
| 20:00 | Ensayo completo | Vichi presenta, Mike opera y Nico cronometra. Repetimos desde cero y comprobamos el respaldo. |

**Si a las 15:30 falla el flujo**, pausamos las tareas secundarias. Probamos primero la entrada y la salida del agente. Con ese resultado aislamos el fallo de integración y recortamos pasos hasta poder repetir el caso.

## 4. Cómo decidimos durante el día

- **Implementación local.** Cada responsable decide. Si cambia lo que otra persona recibe, ambos lo acuerdan antes de modificarlo.
- **Desacuerdo.** Dedicamos hasta cinco minutos. Cada uno propone una opción, votamos y cerramos. Vichi desempata sobre alcance. Mike y Seba resuelven arquitectura con la alternativa más simple que permita probar el caso.
- **Bloqueo.** Si frena a otra persona, avisamos de inmediato. Si trabajamos solos, pedimos ayuda a los 15 minutos indicando qué probamos y qué necesitamos.
- **Revisión de equipo.** Máximo diez minutos. Mostramos qué funciona, identificamos qué falta y acordamos quién lo resuelve. Los detalles se conversan después entre los involucrados.

## 5. Antes de entregar

- [ ] Podemos explicar quién tiene el problema y qué cambia en su trabajo.
- [ ] La demo funciona dos veces seguidas desde el mismo punto de partida.
- [ ] Distinguimos lo que hizo el agente, lo que decidió la persona y cualquier simulación.
- [ ] El pitch cabe en el tiempo oficial. Tenemos el video de respaldo y verificamos la entrega según las bases.
