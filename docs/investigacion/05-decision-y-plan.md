# 05 · Cómo elegir y trabajar

## No decidamos solo por intuición

| Idea | Facilidad del prototipo | Demo | Principal riesgo |
|---|---|---|---|
| Reagenda | Alta, si usamos pocas alternativas | Muy visual y dinámica | Datos de materiales y dependencias; BorK ya cubre seguimiento. |
| Garantía Viva | Muy alta, con una regla explícita | Clara, financiera | Que el problema sea poco frecuente o esté automatizado. |
| Antes de Tapar | Alta, con una sola partida | Muy tangible | Validación experta y competencia de sistemas de calidad. |
| Arriendo Cero | Muy alta | Sencilla | Competencia directa y condiciones de devolución. |
| Relevo | Alta | Visual y económica | Inventarios desactualizados y compatibilidad. |
| CobroListo | Alta | Clara | Mucha competencia y requisitos variables. |
| Aviso a Tiempo | Alta en código, menor en validación | Clara | Interpretación jurídica. |
| Efecto Dominó | Media | Visual | Relacionar cambios con actividades y compras. |

La facilidad y el impacto son valoraciones cualitativas, no notas del jurado ni probabilidades. No sabemos todavía qué perfiles tienen los cinco integrantes. Si el equipo prefiere minimizar programación, Garantía Viva es buena candidata; si queremos una demo más dinámica, Reagenda. El criterio decisivo será el problema que confirme un mentor.

## Preguntas para validar en la inducción o con mentores

1. ¿Cuándo fue la última vez que ocurrió este problema? ¿Qué pasó realmente?
2. ¿Quién lo resuelve hoy, cuánto tiempo le toma y con qué frecuencia ocurre?
3. ¿Qué consecuencias tiene? ¿Existe un caso anonimizado o datos de ejemplo?
4. ¿Qué software utilizan y qué parte sigue siendo manual?
5. ¿Podríamos probarlo en una empresa sin sustituir sus sistemas?

Preguntas específicas: a compras, qué hacen cuando falla una entrega; a Finanzas, cómo reaccionan cuando cambia una garantía; a calidad, cómo evitan cubrir partidas no liberadas.

### Método rápido para decidir juntos

Cada integrante propone una o dos ideas. Seleccionamos tres, preguntamos a mentores y elegimos una. Para ordenar, asignamos notas de 1 a 7 a cada criterio de la rúbrica: pertinencia (25%), avance construible (30%), decisiones técnicas (25%) y valor de uso (20%). Multiplicamos por los pesos y sumamos. No asignar notas sin discutir qué evidencia tenemos.

Veto práctico: si no conocemos al usuario, no podemos conseguir datos, no sabemos qué acción real realizará el agente o necesitamos una integración sin acceso, reducimos el alcance o cambiamos de idea. Una hipótesis de impacto no reemplaza un caso real.

## Construir un agente, no cinco sistemas

Patrón compartido:

**Evento nuevo → interpretación → reglas verificables → acción permitida → respuesta → nueva evaluación → revisión humana.**

Podemos utilizar Next.js, TypeScript, Supabase y una API de IA. Zod sirve para validar los datos que entrega el modelo. Un repositorio y una aplicación son suficientes. Si resulta más sencillo, usamos una base de datos local para la primera demo. El correo puede ser de prueba; una bandeja interna que efectivamente recibe mensajes y persiste acciones es una alternativa si la integración externa falla.

Evitar microservicios, modelos propios, agentes múltiples por moda, autenticación avanzada, ERP, BIM y aplicaciones móviles nativas. La interfaz debe explicar el trabajo realizado y mostrar sus fuentes, estados y decisiones. No presentar una bandeja simulada como integración real.

### Reparto sugerido

| Persona | Foco |
|---|---|
| 1 | Coordinación técnica, integración y estabilidad. |
| 2 | Agente, eventos y herramientas. |
| 3 | Datos, reglas de negocio y documentos. |
| 4 | Interfaz y experiencia de uso. |
| 5 | Mentores, casos de prueba, métricas y pitch. |

Adaptar a las habilidades reales. Todos pueden contribuir a las pruebas; no es necesario que los cinco programen todo el tiempo.

## Agenda propuesta

| Momento | Meta |
|---|---|
| Antes del evento | Investigar, acordar stack, definir candidatos y declarar trabajo previo. |
| Viernes 18 | Validar problema, cerrar alcance y construir el primer flujo. |
| Sábado 19, mañana | Agente funcionando de punta a punta. |
| Sábado, tarde | Casos normales y fallidos, métricas, mentorías y control obligatorio. |
| Sábado, noche | Cerrar funciones, preparar demo y respaldo. |
| Domingo 20 | Ensayar, estabilizar, entregar y presentar. |

Es una agenda interna, no el programa oficial. Confirmar el horario de entrega antes de planificar el domingo. Si descansamos en casa, el horario de recinto disponible suma unas 27 horas antes de descontar comidas y actividades. No son 46 horas efectivas de programación.

## Evidencia para la demo

Preparar 20 casos durante el evento: cinco normales, cinco con problemas, cuatro incompletos, cuatro contradictorios y dos con corrección humana. Si el tiempo no alcanza, hacer menos y explicar qué se probó. Comparar contra un resultado esperado preparado independientemente del agente.

Medir tiempo de revisión, detecciones correctas, falsas alertas, acciones ejecutadas y errores de aprobación. Mostrar un caso no conocido por el agente. Registrar si se equivoca y cómo puede corregirse. No afirmar precisión perfecta sin pruebas.

Los ahorros deben separar monto en riesgo, costo evitable y resultado observado. Ejemplos anteriores son escenarios hipotéticos. Usar datos anonimizados o sintéticos, identificando su procedencia.

## Presentación breve

- **Problema:** una historia concreta y a quién le ocurre.
- **Demo:** entrada nueva, acción del agente, respuesta y resultado.
- **Impacto:** una métrica observada y, si corresponde, una estimación con supuestos.
- **Cierre:** qué hace falta para un piloto, quién es responsable y cómo se supervisa.

Duración tentativa: tres minutos para ensayar, ajustable al formato oficial. Tener una grabación de respaldo no sustituye la demo si el jurado exige ejecución en vivo.

**La meta:** que el jurado reconozca un trabajo real que hoy consume tiempo o dinero, vea cómo el agente lo ejecuta y pueda imaginar un piloto concreto.
