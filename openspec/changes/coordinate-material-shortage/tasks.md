# Tasks

## 1. Base P0

- [ ] 1.1 Vichi y equipo, antes de integrar, confirmar P1–P6 de la sección 0, los valores del caso cero (perfiles en bodega `OC-1038`/`GD-5521`, brecha `B1` sobre el estado inicial del piso 4), el reparto propuesto [R] de S4 y documentar valores de prueba y simulaciones.
- [ ] 1.2 Nico (S0), con el modelo de dominio y junto con Seba, entregar primero ejemplos v1.1 y contratos de API enlazados de `P-TAB` (obra cargada con planchas y perfiles, equivalencia `TB1`–`TB4`/`A1`–`B2`, faltante por bloque, respuesta interpretada, propuesta, decisión y evento del registro) validados con Oscar y Mike; luego completar `P-CER`, `P-PIN`, `P-MOL` y los dos orígenes de recepción antes de marcar la tarea.
- [ ] 1.3 Nico (S0), tras 1.2, cargar primero `P-TAB` (`OC-1043`, `OC-1038` y `GD-5521`) en SQLite con Prisma como versión 1, mostrar versión/origen/fecha, probar rechazo de cruce a otra obra conservando la versión anterior (HU-1) y probar el reinicio al punto de partida (`2026-12-14 08:00`) con bloqueo por rol; luego completar las cuatro partidas, origen inválido, unidad incompatible y datos inciertos/conflicto sin perder la base antes de marcar la tarea.
- [ ] 1.4 Mike y Seba, con 1.2, entregar chat interno por rol y formato común de eventos por partida. Oscar documenta adaptador, arranque local y contingencia sin envíos externos de chat.

## 2. Coordinación P0

- [ ] 2.1 Oscar (S3), con 1.3, 1.4 y S1, entregar consulta e interpretación de compromisos. Completar las dos etapas siguientes antes de marcar la tarea.
  - **Primeras cuatro horas [R].** Hasta tener el ejemplo v1.1 de 1.2, construir la validación de compromisos con un ejemplo sintético propio de P-TAB y ajustarla al acordado desde H0:20. Probar primero con salidas del modelo grabadas, sin red, y luego por API. En plan 2.3, revisar dos veces deja una sola consulta a Rosa por OC-1043 con línea, material, 120 planchas y fecha requerida (HU-5). En plan 2.4, los tramos 70/50, 80/40 y 50 el viernes 18 a las 13:00 llegan a S1 con el texto original. «Quizá el lunes», un exceso sobre el saldo abierto, un dato que no figura en el mensaje y una instrucción ajena piden aclaración o se ignoran sin cambiar lo confirmado (HU-6 y HU-8). El stock físico sigue en cero. Vichi aplica la prueba ciega en H2:00 con mensajes de 1.6 que Oscar no conoce. Con S5 disponible, comprobar que la pausa bloquea la consulta.
  - **Después de H4.** Verificar duplicado y respuesta antigua («Repetición o desfase») y responsable incierto. Mostrar tramos y recálculo en pantalla con S1 y 1.4. Adjuntar evidencia de ambas etapas.
- [ ] 2.2 Mike (S4), con S1 y S3, probar HU-13 en ambos bloques, corrección, rol incorrecto, rechazo, falta de alternativa, negativa, revisión vencida y confirmación repetida.
  - **Plan 3.1, búsqueda para P-TAB.** El motor está implementado y probado con el ejemplo de S1 de la misma revisión. Recomienda el piso 4 con 180 perfiles y ofrece el 6 con 200 si el 4 queda bloqueado. `node --test packages/engine/src/alternatives.test.ts` verifica también falta de stock libre, predecesoras, cruce de horarios, revisión desfasada y pausa. Pendientes la integración con el cálculo de S1 y la aceptación de Seba.
  - **Plan 3.2, lógica de revisión de terreno.** `node --test packages/engine/src/proposal-review.test.ts` verifica corrección del piso 4 con nueva propuesta para el 6, ausencia de alternativa, rechazo con motivo, denegación al proveedor y conservación del plan versión 1, incluido el paso a espera de conformidad. Pendientes la conexión a la bandeja, la persistencia transaccional y la aceptación de Oscar.
  - **Plan 3.3, lógica de doble conformidad.** `node --test packages/engine/src/conformity.test.ts` prueba el caso cero con el faltante de ejemplo: terreno conserva v1, la confirmación de la cuadrilla TB crea v2 con TB3 y TB4 en el piso 6 y reserva 200 perfiles, y una confirmación repetida sobre el estado aplicado no genera escrituras nuevas. También prueba negativa, ausencia de aprobación, actor incorrecto, revisión vencida, pausa y pérdida de viabilidad.
  - **Observaciones de Oscar.** `aceptacion-s4.test.ts` comprueba elección de frente en empate y pausa antes de responder a un reintento. `persist-conformity.test.mjs` comprueba en SQLite una sola escritura de v2 ante dos confirmaciones y reversión si la obra queda en pausa antes del guardado. Quedan pendientes la conexión del adaptador desde el orquestador, la bandeja y el cálculo real de S1.
- [ ] 2.3 Seba (S5), con 1.4 y S4, probar HU-9 y HU-10. Reconstruir tras reinicio y bloquear acciones durante la pausa en todos los flujos.

## 3. Integración P0

- [ ] 3.1 Vichi y equipo, con S0–S7, ensayar los 14 pasos de la sección 10 desde la base sintética. Registrar entrada inédita, variante horaria, bloqueo, resultados y simulaciones.
- [ ] 3.2 Equipo, tras 3.1, adjuntar evidencia por escenario, validar los tres cambios en modo estricto y solicitar revisión humana antes de sincronizar o archivar.
