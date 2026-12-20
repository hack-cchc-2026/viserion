---
name: actualizar-roadmap
description: "Revisar y sincronizar el plan del MVP y el roadmap visual de Leadway antes de cada commit en main y de cada push con destino a main. Usar también cuando se solicite actualizar el roadmap."
---

# Actualizar el roadmap de Leadway

## Qué revisar

- Antes de un commit en `main`, revisa el diff exacto que entrará al commit, incluido el índice cuando corresponda. Antes de un push a `main`, identifica la referencia de origen y el remoto de destino. Revisa todos los commits salientes contra la referencia base de `main` en ese remoto y su cambio acumulado, aunque el commit más reciente sea un merge o un ajuste menor.
- Localiza las tareas afectadas en el [plan del MVP](../../../docs/PLAN-MVP-CASO-CERO.md). Contrasta el cambio con [OpenSpec](../../../openspec/), el código y la evidencia de prueba que corresponda a la revisión que se va a registrar. Solo las capacidades en `openspec/specs/` son especificaciones vigentes. Una propuesta, un commit o un push por sí solos no demuestran que una tarea esté probada, aceptada o desplegada.
- Si el alcance, el estado, la evidencia, el siguiente hito y los bloqueos siguen iguales, deja ambos documentos como están. Informa brevemente el resultado de la revisión.

## Cómo sincronizar

1. Actualiza las tareas, resúmenes, enlaces y bloqueos afectados en el [plan del MVP](../../../docs/PLAN-MVP-CASO-CERO.md). Conserva IDs y responsables. Marca «Hecho» solo con evidencia y registra la aceptación pendiente cuando aplique. Si cambia un estado, revisa los totales por hito con la escala del plan (Hecho = 1, Parcial = 0,5, Pendiente = 0). Si se archivó un cambio, comprueba los enlaces y el listado de especificaciones vigentes.
2. Refleja el efecto visible para la demo en [ROADMAP.html](../../../docs/ROADMAP.html). Revisa el resumen y los títulos y estados de las tarjetas afectadas en `PHASES`. Usa `done`, `doing` o `todo` según la evidencia. Actualiza el cierre estimado y su supuesto en el plan cuando cambien las dependencias o la disponibilidad del equipo. El bloque del encabezado se genera con `node scripts/sync-roadmap.mjs` desde el plan y el hook de commit lo actualiza desde el índice. Actualiza la fecha del plan cuando cambie su contenido de avance.
3. Revisa la coherencia entre las dos vistas y la evidencia citada. Incluye los ajustes pertinentes del roadmap en el commit autorizado. Antes de un push, comprueba que el roadmap actualizado esté en la referencia saliente. Si falta y hace falta un commit adicional fuera del alcance autorizado, informa qué falta y pide autorización para ese commit antes de publicar. Respeta los cambios de otros y las autorizaciones de `AGENTS.md`.
