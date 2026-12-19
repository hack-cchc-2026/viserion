---
name: sincronizar-definicion-funcional
description: "Actualizar docs/DEFINICION-FUNCIONAL.md al proponer, modificar, aplicar, sincronizar, retirar o archivar cambios OpenSpec de Reagenda. Usar también para contrastar alcance y registro de cambios."
---

# Sincronizar la definición funcional

Trabaja desde la raíz del repositorio. En consultas de solo lectura informa las discrepancias sin editar.

1. Identifica el ID y compara el cambio con su versión anterior. Incluye archivos nuevos, modificaciones en el índice y cambios sin preparar. Distingue las ediciones de esta tarea de las ajenas. Revisa propuesta, escenarios añadidos, modificados o eliminados, diseño y tareas afectados en `openspec/changes/<id>/`. Contrasta con `openspec/specs/` para distinguir lo propuesto de lo vigente.
2. Comprueba qué cambia para cada rol, qué dispara el flujo, qué datos usa, qué puede decidir el agente, qué lo bloquea y qué resultado se espera. Incluye cambios de prioridad, alcance y exclusiones. Si solo se marcó una tarea, se corrigió formato o cambió un detalle interno sin impacto documental, informa el motivo y conserva el documento intacto.
3. En la misma tarea, edita [la definición funcional](../../../docs/DEFINICION-FUNCIONAL.md). Actualiza el contenido afectado y sus referencias cruzadas, por ejemplo los usuarios (§4), flujos (§5–6), autonomía (§7), reglas (§8), MVP y demo (§9–10), trazabilidad, historias y slices (§13–16). Conserva los identificadores y la leyenda [V], [D], [H], [R]. Señala las propuestas pendientes y su ID. Si contradicen una decisión ratificada, mantén la decisión y explicita la discrepancia hasta que se resuelva.
4. Al retirar una propuesta, quita su alcance pendiente sin borrar el historial. Al sincronizar o archivar, revisa el estado y los enlaces al cambio movido. Usa la especificación vigente para describir resultados verificados. Esta skill por sí sola no autoriza sincronizar ni archivar OpenSpec.
5. Por cada cambio de alcance agrega una fila al **Registro de cambios** con fecha real, ID y efecto funcional. Si ya está documentado, evita duplicarlo. Revisa el diff, los enlaces y la coherencia de los escenarios positivos y de bloqueo con el texto. Indica el ID y las secciones actualizadas o explica por qué no hubo impacto. Si queda una discrepancia, infórmala antes de dar por cerrada la tarea.

## Ejemplo

Ejemplo de una propuesta que contradice D8. Si el cambio pide controlar la OC del subcontratista, conserva D8 e identifica la propuesta pendiente por su ID. Indica la decisión que falta antes de promoverla.
