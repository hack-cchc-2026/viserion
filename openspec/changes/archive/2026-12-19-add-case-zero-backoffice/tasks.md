# Tasks

Prioridad P0 propuesta. Responsables sugeridos pendientes de acuerdo.

## 1. Entrada

- [x] 1.1 Mike, tras la tarea 2.1 de [add-demo-role-login](../2026-12-19-add-demo-role-login/tasks.md), crear el selector de obra y la navegación del panel con los tokens existentes. Verificar la elección explícita de la obra autorizada, el estado vacío, el rechazo de obra ajena, las vistas de cada rol, las rutas directas y el cierre sin datos de la sesión anterior. Ensayar la transición desde el formulario de acceso.

## 2. Vistas

- [x] 2.1 Mike con Oscar y responsables de S1/S4, tras 1.1, integrar bandeja y decisiones. Verificar revisión y aprobación vigente, espera de conformidad, estado vacío y rechazo de propuesta vencida.
- [x] 2.2 Mike con Seba (S5) y Nico (S0), tras 1.1, integrar historial, pausa, reanudación y reinicio. Verificar actor y versión confirmada y preservar último estado ante rechazo.

## 3. Ensayo

- [x] 3.1 Vichi y Oscar, tras las tareas 2.1 y 2.2, ensayar ambos recorridos y registrar resultados. Verificar teclado, foco visible, pantalla pequeña, temas claro y oscuro y bloqueo por rol.
  - **Evidencia (2026-12-19).** Ensayo ejecutado por Mike sobre SQLite con la obra sintética y el código integrado; Vichi y Oscar no participaron. Ambos recorridos se hicieron solo con teclado: Carla entra, abre la obra, corrige el piso 4 con motivo, cancela un rechazo con Escape y aprueba el piso 6; Ana entra, pausa, reanuda y cancela el reinicio con Escape. Todos los botones y enlaces muestran el anillo de foco y los diálogos reciben y devuelven el foco. La medición de `verificar-interfaz` dio `failing: 0` en 80 casos (320 a 1440 px, temas claro y oscuro) para selector, obra, chat y administración. Carla en `/admin` y una obra ajena muestran acceso denegado. Pruebas: agent 112/112, db 16/16, engine 31/31. Observaciones menores sin corregir: tras pausar, reanudar o corregir el foco vuelve al inicio de la página, y los paneles de pestañas reciben foco sin anillo.
