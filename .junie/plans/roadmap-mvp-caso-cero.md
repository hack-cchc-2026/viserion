---
sessionId: session-261219-215415-b9k4
---

# Roadmap

### Conclusión

Hay dos alcances distintos: el **MVP P0 completo** de 10 horas, que incluye los slices funcionales S0–S7, y el **MVP del caso cero para la demo de cuatro horas**, centrado en P-TAB. El plan de cuatro horas es una propuesta pendiente de acuerdo, no evidencia de entrega. Según `openspec list --json`, los cinco cambios activos están en progreso con 0 tareas completadas; el acceso por rol sí tiene un cambio archivado y una especificación vigente.

### Qué está mapeado

- **Acceso transversal:** `add-demo-role-login` está archivado con sus cinco tareas marcadas. `openspec/specs/demo-role-access/spec.md` define las cuentas, sesión y autorización de servidor. Esto cubre el acceso, no el backoffice del caso cero.
- **MVP P0 de slices:**
  - `coordinate-material-shortage`: S0 datos/validación, S3 consulta e interpretación de compromisos, S4 alternativas y doble conformidad, S5 registro y pausa.
  - `monitor-partida-readiness`: S1 cobertura/estado, S2 alerta por OC propia faltante, S6 aviso de recepción del subcontratista.
  - `record-daily-progress`: S7 parte diario, avance, desviación y recordatorio.
  - `add-case-zero-backoffice`: entrada, bandeja de terreno, historial y controles administrativos; es P0 propuesto.
- **Demo de cuatro horas:** el plan selecciona P-TAB y los pasos 1–7 y 9 de §10.1: revisar y avisar; consultar a Rosa y validar una respuesta nueva; calcular faltantes por bloque; corregir y aprobar una alternativa; recibir la conformidad simulada de Luis; registrar y pausar. Se verifican cálculos y mensajes concretos, pero no se construye el tablero general ni se incluyen P-CER, P-PIN, P-MOL o S7.
- **Fuera del MVP de demo:** el paso 8 (chat combinado real) se presenta como maqueta. S10/documentos está propuesto como P2; S8–S9 son P1; S11–S12 y ERP quedan para después.

### Qué falta para tener la demo repetible

1. **Cerrar acuerdos de entrada:** confirmar valores del caso, contrato v1.1 y prueba ciega; resolver B1 (si el piso 4 figura liberado para que la corrección de terreno tenga sentido). Registrar expresamente qué es sintético o simulado.
2. **Completar el vertical P-TAB:** validar/cargar y reiniciar S0; conectar cálculo y aviso a S1; consulta y respuesta libre validada en S3; propuesta, corrección y doble conformidad en S4; persistencia, historial y pausa en S5. La documentación menciona lógica y una prueba de integración local, pero deja pendientes la conexión al orquestador/API, la bandeja y aceptación de servicio/API.
3. **Conectar la experiencia de demo:** implementar el selector y panel P0 de `add-case-zero-backoffice` sobre el acceso vigente; integrar las vistas de terreno y administración con los servicios. El cambio del panel tiene 0/4 tareas cerradas.
4. **Resolver los límites que afectan al guion:** B2 (aviso a bodega por despacho incompleto) carece de requisito y está marcado P1/recortable; B3 (reprogramar TB5/TB6 al martes) tampoco tiene escenario y está marcado P1/recortable; B4 (chat combinado) queda como maqueta. La decisión de B1 también debe quedar documentada.
5. **Asegurar la corrida:** decidir y ensayar la contingencia ante timeout/fallo del modelo; desplegar con persistencia; correr dos veces desde cero, con variación de cantidades, mensaje ambiguo y pausa; comparar resultados esperados/observados y mantener una lista visible de real vs. simulado. OpenSpec pide evidencia y revisión humana antes de sincronizar/archivar.

### Qué falta para completar todos los slices P0 S0–S7

- **S0:** extender ejemplos, contrato y carga desde P-TAB a P-CER/P-PIN/P-MOL; cubrir unidades incompatibles, desconocido frente a cero, conflictos y origen exclusivo de recepciones; conservar versión anterior ante entradas inválidas y validar reinicio/roles.
- **S1:** completar tablero y estado/evidencia de las cuatro partidas; cubrir reservas, demanda simultánea, disponibilidad incierta y ventanas/horas. El plan de cuatro horas solo toma cálculo P-TAB y aviso a terreno.
- **S2:** implementar y probar el aviso único a compras por OC faltante de P-CER; asegurar que P-PIN, suministrada por subcontratista, no se alerte por falta de OC.
- **S3:** completar duplicados, respuestas antiguas, responsable incierto y recálculo visible; conservar el original y abstenerse ante ambigüedad, datos no respaldados o instrucciones ajenas.
- **S4:** terminar integración con bandeja y persistencia transaccional; probar corrección/rechazo, alternativas inviables, roles, vigencia y cambios concurrentes; aplicar solo con aprobación de terreno y conformidad de la empresa.
- **S5:** integrar registro durable por partida y pausa/reanudación en todos los flujos, incluidos avisos y recordatorios; reconstituir el estado tras reinicio y bloquear acciones durante pausa.
- **S6:** implementar el aviso de recepción de P-PIN a bodega, con dato incompleto/repetido, pausa, deduplicación y stock físico intacto.
- **S7:** registrar partes por asignación, calcular avance/desviación y recordar partes faltantes; distinguir “desconocido” de cero informado y no alterar inventario ni plan automáticamente.
- **Integración P0:** completar el ensayo de los 14 pasos de §10 y guardar evidencia por escenario. Los tres cambios funcionales principales suman 0/17 tareas completadas; `add-case-zero-backoffice` suma 0/4.

### Fuera del cierre S0–S7

S8–S9 (P1: conciliación de guías y avisos al prevencionista) no tienen un cambio activo entre los cinco listados. S10 (documentos) sí tiene propuesta OpenSpec P2, pero no forma parte del MVP de cuatro horas ni bloquea el P0 estructurado. S11–S12 y la integración ERP permanecen posteriores.

# Estado OpenSpec y límites de evidencia

### Estado declarado

- Activos, todos en progreso: `coordinate-material-shortage` 0/9; `monitor-partida-readiness` 0/4; `add-case-zero-backoffice` 0/4; `record-daily-progress` 0/4; `ingest-worksite-documents` 0/6.
- Vigente: únicamente `openspec/specs/demo-role-access/spec.md` aparece bajo `openspec/specs/` en esta revisión. `add-demo-role-login` archivado tiene sus tareas marcadas.
- Los escenarios y pruebas citados en `changes/` son requisitos/propuestas. Los estados de tareas, las menciones a tests y el README no sustituyen evidencia de una corrida del producto.

### Discrepancias y límites

- `docs/PLAN-MVP-CASO-CERO.md` afirma que `openspec/specs/` solo contiene `.gitkeep`, y §14 de `docs/DEFINICION-FUNCIONAL.md` dice que no se escribió nada ahí. Ambas afirmaciones quedaron desactualizadas por `demo-role-access`.
- `README.md` declara acceso por rol y carga de P-TAB en el entorno local; esto es compatible con el alcance del acceso vigente, pero no demuestra por sí solo el flujo integrado P-TAB, el panel ni el ensayo repetible de demo.
- La revisión es documental: no se modificaron archivos, no se ejecutaron pruebas del producto ni `openspec validate --all --strict`. El diccionario `docs/coding-and-architecture-rules.md` se consultó; no hay impacto de reglas o arquitectura por ser un roadmap de solo lectura. Se deben respetar RN1–RN24 al implementar y probar los slices afectados, en especial RN2–RN5, RN9–RN18 y RN22–RN24.

# Delivery Steps

###   Step 1: Acordar alcance y cerrar las brechas del guion
Las decisiones y escenarios de P-TAB están alineados entre el plan de cuatro horas y los cambios OpenSpec antes de implementar el flujo de demo.
- Confirmar valores sintéticos, ventanas, responsables y contrato v1.1 descritos en `docs/PLAN-MVP-CASO-CERO.md`.
- Resolver B1 y decidir si B2 y B3 se formalizan con escenarios OpenSpec o se excluyen del demo; mantener B4 explícitamente como maqueta.
- Definir y ensayar el comportamiento ante fallo/timeout del modelo, sin presentar simulaciones como ejecución real.

###   Step 2: Completar y conectar el flujo P-TAB de la demo
El caso P-TAB recorre revisión, consulta, faltante por bloque, alternativa, doble conformidad, registro y pausa desde la interfaz autenticada.
- Completar el tramo P-TAB de S0/S1/S3/S4/S5 conforme a `coordinate-material-shortage` y `monitor-partida-readiness`.
- Implementar las vistas necesarias de `add-case-zero-backoffice` consumiendo el acceso vigente `demo-role-access`; no rehacer el login ya archivado.
- Integrar servicio/API, bandeja, persistencia, control de roles y pausa; conservar el inventario ante promesas y el plan hasta ambas conformidades.

###   Step 3: Completar el P0 restante de S0–S7
Las cuatro partidas y los flujos de prevención, recepción y avance cubren los requisitos P0 fuera del recorte de cuatro horas.
- Extender S0 a P-CER, P-PIN y P-MOL con validación de unidades, incertidumbre, conflictos y origen de recepción.
- Completar S1-tablero y S2/S6, incluyendo deduplicación, pausa y ausencia de cambios ficticios en stock.
- Completar S3/S4/S5 para respuestas repetidas o vencidas, cambios concurrentes, historial durable y pausa transversal.
- Implementar S7 para parte diario, avance, desviación y recordatorios; ejecutar pruebas de bloqueos y regresiones de cada slice.

###   Step 4: Integrar y validar el MVP P0 completo
El guion de 14 pasos tiene resultados observados y evidencia suficiente para distinguir lo implementado de lo simulado.
- Ensayar la integración S0–S7 con entrada inédita, variante horaria, caso bloqueado, pausa y reinicio.
- Registrar resultados esperados y observados por escenario y comprobar dos corridas reproducibles de la demo P-TAB.
- Ejecutar `openspec validate --all --strict`; sincronizar o archivar cambios solo después de verificación y revisión humana.
- Mantener S8–S9 como P1 y S10–S12/ERP fuera del cierre P0, según sus propuestas y prioridades.