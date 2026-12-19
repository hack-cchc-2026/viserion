# Reagenda · Revisión para el jurado

Evaluación documental del 19 de diciembre de 2026 sobre develop, base 163828b. Referencia en la [ficha de bases v4](../investigacion/01-bases-y-estrategia.md). Esta copia sirve para preparar la entrega. La revisión no acredita recepción, permisos ni una prueba en vivo.

**Conclusión.** El problema y el flujo propuesto encajan en las bases. El mayor riesgo de evaluación es no poder demostrar qué cambió durante la Hack en el repositorio asignado. El tablero organiza bien el trabajo, pero el jurado necesita ver la acción del agente y su efecto sobre una decisión.

## Antes de trasladar la copia

| Prioridad | Qué comprobar | Evidencia de cierre |
|---|---|---|
| P0 · Destino, pp. 6 y 17 | Seba y Vichi confirman el repositorio entregado por la organización y dónde se evalúa el código. Las bases piden desarrollar allí durante el evento. Una copia al cierre no acredita por sí sola ese proceso. | Continuar allí el trabajo evaluable. Si parte se hizo fuera, confirmar con la organización cómo documentarla y conservar fechas y autoría reales. No asumir que exista una rama obligatoria. |
| P0 · Estado inicial, pp. 6 y 17 | Vichi verifica en privado la declaración inicial, su actualización en el check-in y el inventario de reutilización, incluida IA relevante. | Contrastar lo declarado con avances propios y control del sábado. Si falta declarar algo, consultar a la organización antes de utilizarlo. La ausencia de la declaración en Git es esperable. |
| P0 · Divulgación, pp. 12–13 | Nico revisa datos y Vichi revisa permisos. La copia contiene notas de mentoría, transcripciones, atribuciones y material de terceros. | Preparar una selección de archivos aptos para publicación. Revisar también historial si se transfiere, enlaces, grabación, marcas y licencias. Mantener fuera notas identificables, declaraciones privadas y material reservado sin autorización. |
| P0 · Entrega, pp. 5, 8 y 16–17 | Vichi verifica control del sábado, canal, plazo, formatos y duración de cada presentación en la comunicación oficial más reciente. | Registrar confirmación sin datos privados, entregar prototipo y presentación y conservar comprobante. Las 14:00 son el fin de la jornada del domingo. Los tres minutos son de ensayo. |

No trasladar automáticamente todo el árbol de investigación. Priorizar código ejecutable, instrucciones reproducibles, datos sintéticos trazables, pruebas, decisiones y materiales autorizados. Conservar la evidencia original sin reescribirla. Revisar la visibilidad del repositorio receptor antes de subir información. Estas precauciones son recomendaciones de preparación, no formatos impuestos por el concurso.

## Matriz de evaluación

Cada columna de etapa suma 100 %. Las dos rúbricas están en las pp. 9–10. El diagnóstico distingue diseño y prueba. La columna final indica qué observar en el próximo ensayo.

| Peso | Preselección | Final | Estado y prueba sugerida |
|---|---|---|---|
| 30 % | Avance construido durante la hackathon respecto del estado inicial | Demostración funcional verificable | **Parcial.** El chat sigue un guion y Documentos simula el caso de puertas. Mostrar una respuesta nueva que cambie el cálculo y la decisión, con evidencia del avance en el repositorio asignado. |
| 25 % | Pertinencia frente al desafío, usuario y operación | Pertinencia y potencial de impacto | **Alineado en diseño.** El Track 2 menciona anticipar faltantes. El README recoge el 3. Confirmar asignación, mostrar coordinación proveedor–constructora–subcontratista y comparar tiempo de reacción antes y después en un piloto. No extrapolar ahorros. |
| 25 % | Calidad y adecuación de decisiones técnicas al problema y tiempo | Calidad y adecuación de decisiones técnicas y su defensa | **Parcial.** Justificar qué interpreta IA, qué calculan las reglas y quién autoriza. Demostrar respuesta ambigua, duplicado o revisión vencida. Explicar por qué el alcance de sesión basta y qué se pierde al cerrarla. |
| 20 % | Valor de uso y experiencia efectiva, incluidas las cinco preguntas | Claridad de presentación y uso previsto, responsable y validación realista | **Propuesto.** Que una persona identifique el faltante, lo corrija y compruebe el resultado sin ayuda. En la final explicar quién opera el sistema y qué datos y permisos faltan para pilotarlo. |

## Ensayo de aceptación del equipo

Usar el [diseño](../../openspec/changes/coordinate-material-shortage/design.md) y las [tareas](../../openspec/changes/coordinate-material-shortage/tasks.md). Los siguientes son resultados esperados del ejemplo sintético, no mediciones de una obra ni requisitos numéricos oficiales.

1. Nico prepara stock libre cero, necesidades de 65 y 55 y evidencia de origen. Vichi entrega en vivo una respuesta que el intérprete no haya visto. Mantener las respuestas esperadas fuera del contexto del agente.
2. Oscar muestra consulta, texto y tramos. Con 70 a tiempo y 50 tarde quedan 5 para la segunda actividad y faltan 50. Repetir con 80 y 40, ahora faltan 40. Una promesa no aumenta existencias.
3. Mike muestra la evidencia en pantalla. Seba verifica que una respuesta ambigua pida aclaración y que una corrección invalide la propuesta previa. Bloquear piso 4, revisar piso 6 y mantener el plan hasta aprobación y conformidad externa.
4. Vichi recoge resultado observado, versión, prueba, límite y simulaciones. Si solo funciona la maqueta, presentarla como tal. Ensayar por separado avance frente al punto de partida y demostración final.

### Cinco preguntas del Anexo 1, p. 16

| Pregunta | Respuesta de diseño que debe poder defender el equipo |
|---|---|
| ¿Quién es dueño? | Jefatura de terreno. Compras apoya y el subcontratista confirma la disponibilidad de su cuadrilla. |
| ¿Cuándo actúa? | Al revisar una línea crítica pendiente o recibir una actualización. Demostrar el disparador que realmente exista. |
| ¿Hasta dónde llega solo? | Consulta, interpreta, calcula con reglas y propone. Una sustitución, compra o reasignación unilateral queda fuera. |
| ¿Cómo se corrige? | La persona modifica una restricción o rechaza. Se conserva evidencia, se recalcula y se exige una decisión vigente. |
| ¿Qué necesita en una empresa? | Plan, OC por línea, stock y reservas fechados, liberaciones, responsables, consentimiento y accesos. Validar en una obra autorizada con un caso histórico y medir anticipación y alternativas aceptadas. |

## Diferencias que resolver antes del ensayo

- [Roles](ROLES.md) asigna interfaz a Mike e integración a Seba. Las tareas 2.5–2.8 y el contrato plantean otro reparto. Acordar responsables entre ambos y reflejarlos en el tablero sin duplicar trabajo.
- El [guion histórico](../investigacion/propuestas/reagenda.md#10-guion-del-pitch-3-minutos) habla de la mitad, frecuencia semanal y días evitados. Reemplazar esas frases al ensayar por la cifra exacta del caso y una hipótesis de impacto medible. Evitar afirmar integración real con WhatsApp o seguimiento diario sin prueba.
- El caso de puertas y el de planchas no son un flujo integrado demostrado. El borrador local de contrato ayuda a ensayar, pero una salida esperada no verifica la aplicación.
