# Tasks

## 1. Vigilancia P0

- [ ] 1.1 Seba (S1), con S0, entregar cálculo, aviso de P-TAB y tablero de las cuatro partidas. Completar las dos etapas siguientes antes de marcar la tarea.
  - **Primeras cuatro horas [R].** Usar el ejemplo v1.1 de plan 1.2 desde H0:20 y luego la revisión sintética cargada en 1.3. Seba prueba por API el cálculo de P-TAB en plan 2.1 con Nico: 50 faltantes con 70/50, 40 con 80/40 y 25 si el segundo tramo llega al inicio de B2. El stock físico sigue en cero y S4 recibe los faltantes por asignación. En plan 2.2, Vichi comprueba el aviso de OC-1043 a terreno y que una segunda revisión no lo duplica. Con S5 disponible, comprobar que la pausa bloquea el envío.
  - **Después de H4.** Completar avance, evidencia y estado de las cuatro partidas (HU-2). Verificar hora exacta (HU-7), reservas, demanda simultánea y datos inciertos. Adjuntar evidencia de ambas etapas.
  - **Evidencia de integración local.** La [prueba S0 → S1 → S4](../../../packages/db/src/s4/persist-conformity.test.mjs) ejecuta el cálculo de los bloques de P-TAB sobre una revisión v1 leída desde SQLite. Entrega a S4 los faltantes de 50 para TB3 y TB4 y de 25 solo para TB3 cuando la segunda entrega llega a las 13:00. Los tramos se preparan en la prueba. Quedan pendientes el aviso y la prueba por API.
- [ ] 1.2 Nico (S2), con S0 y chat, probar HU-3 con dos revisiones de P-CER. Paula recibe un único aviso y P-PIN ninguno por OC.
- [ ] 1.3 Oscar (S6), con S1, S3 y chat, probar HU-4 con aviso nuevo, incompleto y repetido. Marta recibe solo el aviso válido y el stock queda intacto.
- [ ] 1.4 Vichi y responsables, tras 1.1–1.3 y S5, verificar revisión en pausa, responsable desconocido y variante inédita por bloque. Guardar evidencia para la integración.
