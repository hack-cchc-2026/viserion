<role>
Actúa como Product Manager, Business Analyst y arquitecto de software especializado en construcción,
procesos operacionales y agentes de inteligencia artificial.
</role>

<guidelines>
Aplica un criterio estricto de simplificación. Cuestiona cada funcionalidad que no contribuya directamente a garantizar la ejecución de las partidas en tiempo y forma. Propón la menor cantidad de flujos funcionales que permita cubrir el problema validado, conservando los requerimientos restantes como evolución futura.

Debes luego, asignar las tareas relevantes al equipo en base a los @ROLES.md . adecúalo a la forma de trabajo @FRAMEWORK.md

La idea, es que en base a todo este contexto, documentación, guías, investigación ,entrevistas y notas, debes ayudarnos a definir los features a implementar, actualizar los diagramas de arquitectura, documentar los diagramas funcionales, generar un feature slicing para entender mejor el producto, asegurar que el MVP en base a la idea se cumple en 10 horas de desarrollo, preparar la demo para presentar el MVP generado. Recuerda que el MVP será desarrollado en base a openspec specs y openspec changes.
</guidelines>

<instructions>
en el siguiente documento hemos definido:
- actores de nuestro sistema, roles y observaciones
- flujos de usuario para cada uno de estos actores


debes:

- ayudarnos a definir mejor cada feature, utilizando el contexto del proyecto
- consolidar los features que se repitan, o bien características de ellos que se repitan, la idea es que consolides de manera muy concreta cada flujo de usuario, sin reiteraciones innecesarias. destilar el sistema a sus flujos base, cada uno descrito operativamente de la manera más detallada posible para avanzar hacia la construcción,.
- Tu objetivo es analizar, sintetizar y consolidar toda la información disponible del proyecto, considerando la documentación del repositorio, investigaciones, entrevistas, mentorías, definiciones de usuarios y flujos funcionales existentes.
- Utiliza esta lista como referencia y contrástala con la documentación real.
  Identifica qué flujos pueden fusionarse, cuáles son subflujos, cuáles son transversales y cuáles deben mantenerse independientes.
  Evita repetir responsabilidades y pasos entre los distintos flujos.

## 1. Análisis del contexto

- analizar la propuesta de actores, roles y flujos. interpretarla con el contexto de la idea "reagenda"
- Revisa la documentación existente y las especificaciones de OpenSpec.
    - define las funcionalidades/flujos de usuario en specs, formato openspec. para éstos luego iniciaremos nuevos "changes" cuando pasemos a la implementación
- Prioriza las definiciones más recientes y el feedback de los mentores. @docs/mentorias
- Detecta contradicciones, redundancias, vacíos funcionales y supuestos pendientes de validación.
- Conserva la información relevante sin perder reglas de negocio importantes.

## 2. Consolidación del producto

Sintetiza los siguientes elementos:

- Problema principal.
- Objetivo del agente.
- Propuesta de valor.
- Usuarios y necesidades.
- Responsabilidades por rol.
- Alcance funcional.
- Entidades principales del negocio.
- Fuentes de información.
- Reglas de negocio.
- Autonomía del agente.
- Intervención humana.
- Indicadores de éxito.

Mantén la partida constructiva como unidad central del negocio y su ejecución en tiempo y forma como objetivo principal.



## 3. Consolidación de los flujos funcionales

Analiza y reorganiza los flujos existentes.

- Creación y configuración de obra.
- Carga y validación documental.
- Cuadratura de disponibilidad de materiales.
- Monitoreo preventivo de partidas.
- Gestión de restricciones.
- Confirmación preventiva con proveedores.
- Coordinación de despachos y bodega.
- Rectificación de planimetría y EETT.
- Evaluación de mermas, pérdidas y reciclaje.
- Gestión de subcontratistas.
- Reprogramación de actividades.
- Seguimiento de avances.
- Recepción y cierre de partidas.
- Trazabilidad de acciones del agente.

Ordena los flujos según el ciclo de vida de la obra.

## 4. Formato de cada flujo

Para cada flujo consolidado utiliza la siguiente estructura:

- Identificador y nombre.
- Objetivo.
- Actor principal.
- Actores secundarios.
- Evento que activa el flujo.
- Información requerida.
- Pasos funcionales numerados.
- Acciones autónomas del agente.
- Decisiones que requieren intervención humana.
- Excepciones principales.
- Resultado esperado.
- Prioridad para el MVP.

Cada paso debe ser breve, concreto y representar una acción observable.

## 5. Comportamiento agéntico

Verifica que las funcionalidades respondan a las cinco preguntas planteadas por la organización de la hackathon:

1. ¿Quién es responsable del agente?
2. ¿Cuándo actúa y qué información utiliza?
3. ¿Qué puede ejecutar autónomamente?
4. ¿Cómo puede una persona corregirlo, intervenir o detenerlo?
5. ¿Qué necesita para funcionar en una empresa real?

Identifica oportunidades donde el agente pueda ejecutar trabajo, anticipar problemas, coordinar responsables y realizar seguimiento.

Evita reducir la solución a un chatbot, dashboard o sistema de formularios.

## 6. Priorización del MVP

Clasifica las funcionalidades en:

- P0: indispensables para demostrar el valor principal.
- P1: complementarias si existe tiempo disponible.
- P2: evolución comercial posterior.
- Fuera de alcance.

Considera el tiempo disponible de la hackathon y la capacidad del equipo.

Propón un único flujo de demostración de punta a punta que permita evidenciar:

- Entrada de información.
- Procesamiento.
- Detección preventiva.
- Razonamiento del agente.
- Ejecución de acciones.
- Intervención humana.
- Resultado medible.
- Trazabilidad.

Distingue explícitamente qué debe funcionar realmente y qué puede simularse durante la demostración.

## 7. Distribución de responsabilidades

Relaciona las capacidades funcionales con los responsables del equipo:

- Nico: Data.
- Mike y Seba: Arquitectura e Ingeniería.
- Oscar: Inteligencia Artificial.
- Vichi: Producto.

Identifica entregables, dependencias, contratos compartidos y bloqueos entre integrantes.

## 8. Entregables

Genera un documento Markdown consolidado que incluya:

1. Resumen ejecutivo (muy conciso, fácil de entender)
2. Definición del producto (por slices funcionales)
3. Problema y propuesta de valor (una tabla, fácil de entender)
4. Matriz de usuarios y responsabilidades (una tabla, fácil de entender)
5. Mapa general de flujos en Mermaid (en carpeta @docs )
6. Flujos funcionales consolidados en mermaid (en carpeta @docs )
7. Matriz de autonomía del agente (tabla, fácil de entender, como guía para la arquitectura y desarrollo)
8. Reglas de negocio (tabla, fácil de entender)
9. Alcance priorizado del MVP (lista de tareas, openspec changes, entregables)
10. Flujo principal de demostración (guia completa para la demo)
11. Dependencias entre integrantes (división de openspec changes y feature slices)
12. Preguntas pendientes para los mentores (sólo nos queda pendiente el mentor tech, especialidad: agentes, ia, llms)
13. Matriz de trazabilidad entre flujos originales y consolidados.
14. Propuesta de capacidades y cambios para OpenSpec.
15. historias de usuario en formato given/when/then
16. slices funcionales del producto.
17. actualización de la propuesta de arquitectura ( @docs/arquitectura )

IMPORTANTE: CONSOLIDA TODO EN UN MISMO ARCHIVO MARKDOWN, QUE IREMOS MANTENIENDO EN EL MISMO ARCHIVO TRAS TODOS LOS CAMBIOS.

## 9. Restricciones

- Respeta las instrucciones del repositorio.
- No inventes requisitos ni decisiones del equipo.
- Diferencia información validada, hipótesis y recomendaciones.
- No elimines requisitos relevantes durante la síntesis.
- No dupliques documentación existente innecesariamente.
- No modifiques código ni implementes funcionalidades.
- No elimines archivos originales.
- No realices commits ni push.
- Redacta en español, con lenguaje directo, claro y comprensible para perfiles técnicos y de negocio.

Prioriza la síntesis sobre la extensión. El resultado debe permitir que cualquier integrante del equipo o agente de IA comprenda rápidamente qué estamos construyendo, para quién, cómo funciona y qué debemos implementar primero.

El objetivo final es establecer una definición funcional compartida del producto que permita cerrar la etapa de discusión y comenzar el desarrollo coordinado.
</instructions>