# Evaluación de las skills de Reagenda

Las diez carpetas de [.agents/skills](../.agents/skills/) son la fuente compartida. Cada una contiene un `SKILL.md` y dos casos en `evals/evals.json`. Los archivos de entrada se resuelven desde la raíz de la copia de ensayo. Los casos son pruebas pendientes de ejecución hasta que se guarde la evidencia.

## Preparar una comparación

1. Usa la revisión `e0caab0` como referencia inicial. Para iteraciones posteriores registra el commit anterior y el candidato. Prepara dos copias aisladas del mismo proyecto de ensayo por caso. Cambia solo la versión de la skill que se evalúa, incluidos sus recursos. Evita cargar la otra versión mediante alias.
2. Conserva el estado inicial de los archivos del caso, salvo las preparaciones indicadas abajo. Para consultas fuera del proyecto usa un directorio vacío. Para preguntas de ayuda sin archivos basta el prompt. Mantén las mismas herramientas y permisos en ambas ejecuciones. Ninguna prueba autoriza instalar, ejecutar código externo, publicar o usar datos privados.
3. Usa una sesión limpia por variante. Entrega al agente solo la skill, el prompt y el contexto de entrada. Reserva el resultado esperado y los criterios para quien evalúa. Para comprobar descubrimiento, repite el prompt sin nombrar la skill y registra cuál se activó.
4. Conserva fuera del repositorio las respuestas, diferencias de archivos y pruebas en `<skill>-workspace/iteration-1/eval-<id>/{old_skill,with_skill}/outputs/`. Registra duración y tokens en `timing.json` si están disponibles.

## Preparación de casos específicos

- **Sincronización y archivo, caso 1.** Solo en el ensayo, simula una revisión humana favorable y resultados satisfactorios para las cuatro tareas de avance. Márcalas como completadas en la copia. Para sincronización, deja ausente `progress-tracking` en las specs vigentes y crea una capacidad independiente de control con un requisito y un escenario válido. Conserva su contenido para compararlo. Para archivo, prepara `progress-tracking/spec.md` en las specs vigentes con el propósito y los requisitos completos del delta bajo `## Requirements`. Comprueba que el destino de archivo esté libre. Nunca traslades esta evidencia simulada al proyecto.
- **Definición funcional, caso 1.** Usa el texto del prompt como propuesta en `openspec/changes/filtrar-alertas/proposal.md` de la copia. Haz las dos revisiones sobre esa misma copia para detectar duplicados. En el caso 2 modifica solo la sangría de una línea en blanco.
- **Diccionario, caso 2.** Introduce una corrección ortográfica en el README de la copia, sin cambiar ninguna instrucción.
- **Aplicación, caso 2.** Conserva 1.1 sin completar y sin implementación disponible de S1. En los casos de bloqueo de sincronización y archivo conserva el estado original sin pruebas ni aprobación.

## Calificación

Para cada criterio guarda en `grading.json` el texto, el veredicto y una cita, ruta o diferencia concreta. Marca las ejecuciones impedidas por falta de herramientas o permisos como bloqueadas y repórtalas aparte. En `benchmark.json` resume por versión los aciertos sobre criterios evaluados, bloqueos y costes disponibles. Compara en especial los efectos secundarios y revisa manualmente los resultados ambiguos antes de ajustar instrucciones y repetir ambas variantes.

Al regenerar integraciones de OpenSpec revisa el diff de las siete skills generadas. Verifica que las instrucciones locales, referencias y casos sigan disponibles desde Codex, Claude y Junie.

Guías de [inicio](https://agentskills.io/skill-creation/quickstart), [buenas prácticas](https://agentskills.io/skill-creation/best-practices) y [evaluación](https://agentskills.io/skill-creation/evaluating-skills).
