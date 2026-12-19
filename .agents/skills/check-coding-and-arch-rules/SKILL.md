---
name: check-coding-and-arch-rules
description: "Revisar reglas de negocio, arquitectura, contratos y dependencias antes y después de cada cambio de Reagenda, incluso fuera de OpenSpec. Usar también para auditar discrepancias sin editar."
---

# Revisar reglas y arquitectura de Reagenda

1. **Antes de editar**, lee el [diccionario](../../../docs/coding-and-architecture-rules.md) desde la raíz del proyecto en `docs/coding-and-architecture-rules.md`. Por cada cambio identifica las RN, componentes, actores y slices afectados. Incluye consumidores indirectos. Si es una revisión de solo lectura, informa los hallazgos sin editar.
2. **Contrasta las fuentes** enlazadas en el diccionario. Comprueba la definición funcional, el JSON de arquitectura y los contratos pertinentes. Distingue decisiones, hipótesis, propuestas OpenSpec y comportamiento vigente. Si hay una contradicción sin resolver, señala los dos textos y el efecto. Detén solo la parte que requiere una decisión.
3. **Al editar**, conserva los identificadores. Si cambia una regla o contrato, actualiza su fuente y el diccionario en la misma tarea según el alcance autorizado. Para cambios OpenSpec aplica también `sincronizar-definicion-funcional`. Si cambia la arquitectura, edita `../../../docs/arquitectura/diagrama/reagenda.json` y sigue su README para las vistas generadas. Respeta las autorizaciones de ejecución. No modifiques las vistas a mano.
4. **Antes de cerrar**, relee las entradas afectadas y compara el diff completo de la tarea, incluidos archivos nuevos, con las fuentes. Verifica enlaces, cobertura de RN y componentes, y el productor y consumidores de cada contrato modificado. Para cambios de comportamiento contrasta un caso positivo y un bloqueo. Por ejemplo, una promesa puede cambiar la proyección pero debe dejar intacto el stock (RN4).
5. **Informa** qué reglas y componentes revisaste, qué comprobaste y qué sigue pendiente. Distingue revisión documental de pruebas ejecutadas. Si no hay impacto en reglas ni arquitectura, explica brevemente por qué y evita cambios de relleno.

## Ejemplo

Ejemplo de revisión de una promesa de entrega. RN4 afecta a `interp` y `motor`. Al confirmar 50 unidades futuras, la proyección cambia y el inventario conserva el saldo anterior. Informa qué evidencia observaste y qué falta ejecutar.
