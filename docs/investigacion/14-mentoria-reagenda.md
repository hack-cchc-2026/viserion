# 14 · Mentoría sobre Reagenda (nombre propuesto)

**Hackathon CChC 2026 · 18 de diciembre de 2026**

Fuente primaria cualitativa. El equipo tomó apuntes de una conversación con el mentor. Solo la primera sección resume sus observaciones. Las demás desarrollan propuestas para [Reagenda](propuestas/reagenda.md) que el equipo aún debe validar.

## Observaciones del mentor

- **Compras y subcontratación.** La constructora puede contratar un resultado terminado, como una sala lista. En ese caso, el subcontratista puede gestionar los materiales y emitir sus propias órdenes de compra.
- **Especificaciones técnicas (EETT).** Los apuntes mencionan su utilidad para entender las partidas y sus requerimientos. La referencia oral quedó incompleta. Falta confirmar qué información esperaba obtener el mentor de las EETT.
- **Cubicación.** El mentor destacó el valor de calcular cantidades con precisión y corregirlas a medida que llegan nuevos antecedentes.

## Propuesta del equipo

Para cada partida, identificar por separado quién ejecuta, quién suministra cada material y quién responde por la fecha de entrega. Una partida subcontratada también puede usar materiales de la constructora. Si falta un responsable, pedir confirmación antes de dirigir la alerta.

Cruzar las EETT, los planos y el itemizado disponibles con la planificación y los compromisos de entrega. Registrar la fuente, versión, unidad, supuestos y fecha de cada cálculo. Si dos fuentes discrepan, mostrar la diferencia y pedir revisión. Conservar el cálculo anterior y explicar qué cambió al recalcular.

Cuando la constructora suministra, comparar lo requerido, lo comprado y lo utilizable. Contar solo el saldo pendiente confirmado para la fecha, sin duplicar lo ya recibido. Cuando el subcontratista suministra, seguir su compromiso de entrega o término. La falta de una orden de compra de la constructora no indica por sí sola un faltante.

## Dos pruebas propuestas para el MVP

Ambos ejemplos usan datos sintéticos. La demo parte de medidas revisadas y una regla de consumo explícita. La lectura automática de planos queda fuera de estas pruebas.

### A. La constructora suministra el revestimiento

El plano revisado cambia la superficie de 40 a 44 m². El itemizado indica 5 piezas por m², sin merma en este ejemplo. De las 200 piezas compradas, 150 están disponibles y 50 tienen entrega confirmada antes del inicio.

**Resultado esperado.** El agente muestra el cambio de 200 a 220 piezas. Faltan 70 en bodega y quedarán 20 por cubrir si llega el saldo. Avisa a compras, propone conseguir 20 piezas adicionales y señala la partida en riesgo. Si se confirman solo 30 de las 50 a tiempo, actualiza el faltante previsto a 40 y conserva el cálculo anterior.

### B. El subcontratista entrega una sala terminada

El subcontratista aporta los materiales y cambia la entrega del martes al jueves al cierre de la jornada. La inspección estaba prevista para el miércoles y requiere la sala terminada.

**Resultado esperado.** El agente identifica al subcontratista, pide un plan de recuperación y marca la inspección del miércoles como bloqueada. Propone el viernes si el inspector y el frente están disponibles. No genera una orden de compra de la constructora ni atribuye al proyecto completo dos días de atraso.

En ambos casos, el jefe de terreno puede aprobar, rechazar o corregir la propuesta. El plan vigente se conserva hasta la aprobación. La decisión queda vinculada a la evidencia y a la versión del cálculo.

## Preguntas para la próxima mentoría

- ¿Qué dato concreto de las EETT debería extraerse y con qué documento se contrasta?
- ¿Quién valida una corrección de cubicación y cómo se registran las mermas y los redondeos?
- Si el subcontratista aporta los materiales, ¿qué evidencia de avance o entrega recibe la obra y con cuánta anticipación?
