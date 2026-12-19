# Ventana Vial (nombre propuesto): intervención de grandes obras con impacto en movilidad

**Propuesta independiente · 18 de diciembre de 2026.** Nombre propuesto por el equipo, no producto existente. Desarrolla la línea antes llamada Etapas Viales (nombre propuesto) en el catálogo, con un alcance específico. Estado: hipótesis para validar; sin piloto ni implementación. Sustento y mercado: [11 · Investigación vial](../11-validacion-planificacion-impacto-vial.md).

## 1. La idea

**Un agente que revisa una ventana de intervención vial antes de comprometerla: reúne antecedentes, detecta incompatibilidades con otras obras conocidas y compara alternativas para revisión profesional.**

El usuario inicial sería el profesional que prepara o coordina desvíos de una gran obra, dentro de una consultora de transporte o contratista. Trabaja con fechas, tramos, pistas, accesos y restricciones; necesita presentar una alternativa defendible y mantenerla actualizada cuando cambian las condiciones.

No requiere usar Reagenda. Tiene dueño, disparadores, datos y resultado propios. Su unidad de trabajo es una **versión de intervención sobre la red vial**, no una compra ni una reasignación de cuadrillas.

## 2. El dolor concreto

Una obra propone cerrar una conexión durante un fin de semana. Su desvío utiliza una calle que aparece disponible en el plano original. Después llega una actualización: esa calle tendrá otra intervención durante parte del mismo período. Hay que revisar el conflicto, buscar otra ventana o ruta permitida, contrastar el efecto sobre servicios y regenerar el paquete de revisión.

**Caso ilustrativo, completamente ficticio:** la constructora de un paso bajo nivel prepara una intervención para un fin de semana de enero de 2027. Una sanitaria comunica que ocupará parte de la ruta alternativa. El plan está repartido entre un plano, una programación y correos. El agente transforma la actualización en un cambio revisable, detecta la coincidencia y prepara alternativas con sus condiciones pendientes.

El caso público del puente Lo Saldes respalda que fases de obra y actuaciones cercanas pueden afectar movilidad en 2026–2027. No se atribuye este escenario ficticio a esa obra ni se afirma que sus responsables hayan cometido errores.

## 3. Qué decisión ayuda a tomar

**¿Qué alternativa conocida podemos proponer para esta etapa, con qué impacto representado y qué antecedentes o autorizaciones siguen pendientes?**

El agente filtra primero las incompatibilidades expresadas como reglas. Entre las alternativas restantes, compara resultados de conectividad y, si hay modelo válido para explorar, indicadores simulados. No garantiza el óptimo global. La mejor alternativa evaluada puede seguir pendiente de revisión y autorización.

| Alternativa ficticia | Qué comprueba el agente | Resultado posible |
|---|---|---|
| Mantener cierre y desvío originales | Superposición temporal y tramo ocupado. | Incompatible según datos recibidos; requiere revisión. |
| Mover a otra ventana propuesta por el especialista | Fecha disponible, plazo de obra y condiciones documentadas. | Candidata; aprobación pendiente. |
| Ejecutar en dos etapas con otra ruta permitida | Conectividad, accesos protegidos y comparación de indicadores. | Candidata condicionada a revisión técnica. |
| Mantener circulación y aplazar la etapa | Efecto sobre secuencia de obra. | Alternativa de referencia si no hay opción aceptable. |

No se inventan minutos ahorrados. Las cifras deben salir del motor y sus datos, o declararse como valores ilustrativos sin presentarlas como resultado calculado.

## 4. Ciclo del agente y límites

1. Recibe una actualización por archivo o mensaje de prueba y conserva el original.
2. Extrae tramo, sentido, ocupación, fechas y responsable; pide aclaración de datos ambiguos.
3. Una persona confirma la correspondencia con la red: calles con nombres iguales no son un enlace inequívoco.
4. Cruza la versión propuesta con intervenciones conocidas y restricciones vigentes.
5. Solicita antecedentes faltantes al responsable por canal autorizado.
6. Evalúa un catálogo pequeño de alternativas preparado por un especialista. Calcula conectividad y, cuando corresponda, invoca simulación reproducible.
7. Presenta diferencias, supuestos, cobertura de datos y condiciones pendientes.
8. Recibe corrección o aprobación para preparar el paquete de revisión. Guarda versión, evidencia y destinatarios.
9. Si cambia una condición, invalida el análisis anterior y vuelve a revisar.

La aprobación interna permite preparar o circular una propuesta; **no equivale a autorización para intervenir la vía**. No opera semáforos, no publica cierres reales ni tramita solicitudes externas desde la demo. En un piloto, las facultades y los canales se configuran con la empresa y las autoridades correspondientes.

## 5. Track y alineación con la CChC

**Principal recomendado: Track 2 · Agentes para la obra**, por planificación y coordinación de una fase de ejecución. **Secundario: Track 1**, si prepara o revisa alternativas de ingeniería. Si el foco cambiara a impacto permanente de un desarrollo antes de construir, habría que evaluar Track 1 como principal. La asignación formal del equipo no está confirmada por esta propuesta.

Las bases locales v4, Anexo 1, pp. 15–16, permiten cruces. La pertinencia está en una decisión operacional con responsable, evidencia y límites. Para una demo de 40 horas, se prioriza el ciclo completo sobre cobertura territorial.

El aporte a los desafíos CChC es compatibilizar ejecución de infraestructura con movilidad y bienestar de comunidades. La investigación [11](../11-validacion-planificacion-impacto-vial.md) lo vincula al IDS 2026–2035 y a los desafíos urbanos actuales. Esto no acredita respaldo institucional a la propuesta ni una compra futura.

## 6. Las cinco preguntas del agente

| Pregunta | Respuesta propuesta |
|---|---|
| ¿Quién es su dueño? | Coordinador de desvíos o responsable de ingeniería de tránsito de la consultora/contratista. Confirmar el cargo en el proyecto. |
| ¿Cuándo actúa? | Al cambiar una etapa, recibir una intervención vecina o revisar una ventana próxima. |
| ¿Hasta dónde llega solo? | Extrae, solicita datos autorizados, detecta incompatibilidades, ejecuta controles y prepara alternativas. La selección técnica y los actos formales quedan sujetos a facultades humanas. |
| ¿Cómo se corrige? | El profesional corrige georreferencia, ventanas, restricciones y supuestos. Cada cambio produce una nueva versión y recalcula resultados afectados. |
| ¿Qué necesita para funcionar en una empresa real? | Inventario actualizado, planes y condiciones, especialista responsable, red verificada y, para estimar tránsito, aforos y modelo calibrado; además de canales y permisos de acceso. |

## 7. Datos y alcance de una demo honesta

| Datos | Para la demo | Para uso real |
|---|---|---|
| Red | Red sintética pequeña con sentidos y giros explícitos. | Red revisada; geometría pública no prueba configuración operativa actual. |
| Intervenciones | Dos obras ficticias y un cambio recibido en vivo. | Datos autorizados, vigentes y con cobertura conocida. |
| Restricciones | Acceso a emergencia, paso peatonal y ventana no disponible, definidos para el escenario. | Reglas verificadas por especialista y documentos aplicables. |
| Alternativas | Tres opciones predefinidas, con parámetros modificables. | Diseños revisados y susceptibles de tramitación. |
| Demanda | Sintética y etiquetada; opcional para comparación exploratoria. | Aforos, giros, buses, peatones y calibración. |
| Evidencia | Mensajes/documentos sintéticos con versiones. | Expedientes y autorizaciones de uso; tratamiento de confidencialidad. |

BIM puede aportar sectores y etapas intervenidas. No es necesario para el ciclo ni contiene demanda vial. No se ha comprobado una API nacional completa de cortes. El inventario puede comenzar con carga manual revisada, exportados o una API simulada propia; nunca presentarla como integración con el MTT.

Una API de prueba podría representar `interventions`, `protected-accesses`, `candidate-windows` y `scenario-results`. Es un diseño propuesto, no un servicio ya disponible. La detección y persistencia del agente deben funcionar con entradas nuevas.

## 8. Arquitectura y estado del arte aplicado

Un modelo de lenguaje interpreta documentos y redacta solicitudes. Código validado controla fechas, IDs, superposiciones, conectividad y versiones. Un motor como SUMO calcula el comportamiento simulado si está integrado; el LLM no inventa flujos ni tiempos de viaje. Un profesional evalúa lo que el sistema no representa y decide qué alternativa promover.

**Diferencia por probar:** conectar una actualización con el trabajo de revisión y comparación de una ventana en el proceso chileno. El mercado ya ofrece coordinación en one.network, simulación en PTV/Aimsun y preparación de planes en RapidPlan. La investigación académica también conecta agentes con SUMO. La propuesta no reclama novedad en esas piezas.

Para 40 horas: una aplicación web, base pequeña, mapa esquemático y un orquestador con herramientas. No hace falta un conjunto de agentes autónomos ni desarrollar un simulador propio. Los componentes y datos preexistentes deben declararse y respetar licencias. El código evaluado se construye durante el evento en el repositorio asignado.

## 9. Demo y pruebas de aceptación

**Demo mínima funcional:**

1. Se muestra una propuesta de cierre, sus fuentes y las intervenciones conocidas.
2. Un integrante introduce una comunicación nueva que cambia el horario de otra obra.
3. El agente pide una fecha faltante o confirmación de tramo si corresponde.
4. Detecta que el desvío cruza la intervención durante el mismo horario y muestra la evidencia.
5. Compara las tres opciones definidas. Una se rechaza porque pierde un acceso protegido; otra queda por confirmar.
6. El especialista corrige una restricción y el sistema vuelve a evaluar.
7. Se aprueba preparar una versión para revisión, se genera el resumen y se conserva el historial.

**Si existe simulación integrada:** ejecutar situación base y alternativas con la misma demanda, varias semillas y horizonte suficiente. Mostrar demora, colas, viajes completados y demanda no servida; una caída de viajes atendidos no puede interpretarse como mejora de tránsito. No extrapolar el resultado sintético a una calle real.

**Pruebas que deben pasar:** actualización fuera de orden, calle ambigua, conflicto sin alternativa, cierre de una ruta protegida, datos externos vencidos, entrada duplicada y cambio posterior a una aprobación. Si se usa solo un grafo, demostrar incompatibilidades y conectividad; no llamar a eso microsimulación ni estimación de congestión.

## 10. Plan de 40 horas y validación comercial

| Tiempo transcurrido | Entregable |
|---|---|
| 0–4 h | Profesional identifica un caso reciente; se fija una red pequeña, un responsable y tres alternativas. |
| 4–14 h | Importación y actualización, superposición, grafo y restricciones con fuentes. |
| 14–24 h | Comparación, solicitud de datos, corrección, aprobación y registro persistente. |
| 24–30 h | Si el flujo está estable y hay experiencia suficiente, integrar simulación exploratoria; en caso contrario, completar bien la revisión documental y topológica. |
| 30–36 h | Casos inválidos, cobertura de datos y verificaciones de consistencia. |
| 36–40 h | Ensayo, explicación de límites y contingencia de conectividad. |

Distribución sugerida: diseño de producto/entrevista; un ingeniero en datos y extracción; uno en controles y grafo; uno en interfaz/mapa; uno en persistencia, integración y verificación. Ninguno reemplaza al especialista de transporte.

**Comprador inicial hipotético:** consultora que produce/revisa múltiples planes o contratista/concesionaria con intervenciones recurrentes. Primera hipótesis comercial: herramienta por proyecto o equipo. No se propone un precio sin entrevistas. Empezar por un usuario con acceso a los antecedentes, en lugar de depender de desplegar una plataforma en todos los municipios.

**Medir en un piloto:** tiempo hasta una propuesta revisable, omisiones detectadas antes de envío, aclaraciones requeridas, porcentaje de alternativas aceptadas y costo de mantener los datos. Solo con seguimiento posterior atribuir menos reprocesos o menos retrasos; no prometer reducir congestión en un porcentaje.

## 11. Qué la sostiene y qué la descartaría

**Se sostiene:** problema específico de infraestructura y construcción; trabajo recurrente identificable; caso público chileno de simultaneidad; mercado de herramientas y servicios que acredita que existe una actividad económica; demo posible con límites explícitos.

**Falta confirmar:** el flujo manual exacto, frecuencia de cambios, inventario accesible, comprador, valor adicional frente al software actual y aceptación de la salida por el profesional.

Preguntas para dos consultoras y una contratista: «Muéstranos el último cambio de desvío: ¿qué hubo que revisar, qué archivos cambiaron, cuánto demoró y quién lo aprobó?», «¿Cómo conocen las obras cercanas?», «¿Qué ya automatiza su herramienta?», «¿Qué resultado pagarían por recibir?». Pedir ejemplos anonimizados y autorización para usarlos.

**Descartar o reformular** si no hay acceso al inventario necesario, si el profesional resuelve el caso sin reproceso relevante, si su herramienta ya cubre el flujo, o si las exigencias centrales son decisiones de ingeniería que el agente no puede apoyar con evidencia. La importancia de la congestión no basta para validar este producto.

## 12. Pitch propuesto

«Una gran obra no interviene una calle aislada: cambia accesos y desvíos que pueden coincidir con otras intervenciones. Ventana Vial (nombre propuesto) ayuda al coordinador a revisar esos cambios antes de comprometer una etapa. Recibe la actualización, detecta incompatibilidades con la información disponible y prepara alternativas trazables para revisión profesional. Hoy demostramos ese ciclo en una red sintética; para un piloto necesitamos un proyecto, su especialista y antecedentes autorizados».

**Resultado de la evaluación:** propuesta independiente razonable para explorar, con validación comercial y técnica pendiente. El alcance de hackathon se sostiene como agente de revisión y comparación; la planificación vial integral de grandes proyectos requiere una etapa posterior y especialistas.
