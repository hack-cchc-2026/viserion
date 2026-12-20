# Tasks

## 1. Ruta y permisos

- [x] 1.1 **P0 · API y autenticación.** Tras acordar el alcance, añadir el permiso global explícito en `lib/auth` y compartir la invocación de servidor del lote entre ambas rutas. Probar sesión válida, sesión vencida, cargo incorrecto, administrador sin permiso, origen ajeno y configuración vacía. Cada rechazo debe evitar la ejecución.
- [x] 1.2 **P0 · API y contratos.** Después de 1.1, conectar el POST de administración y validar el cuerpo vacío y los tres totales de la respuesta. Demostrar que la ruta interna conserva su propia autenticación y que el disparador por obra sigue operando por separado.

Evidencia de 1.1–1.2: 18 pruebas web y 14 comprobaciones HTTP con sesiones en SQLite sintético. Las solicitudes rechazadas no llaman al lote. Las rutas globales tienen guardas independientes y ambas alcanzaron el servicio compartido con sus credenciales válidas. En el ensayo HTTP, el modelo desactivado respondió 503; la prueba del handler verificó la respuesta parcial con tres totales. Un administrador sin permiso global obtuvo 200 en la revisión de su propia obra.

## 2. Panel y verificación

- [x] 2.1 **P0 · Web.** Después de 1.2, añadir «Analizar todas las obras» a `/admin` con `lib/api`, componentes existentes y tokens. Comprobar visibilidad por permiso, un solo envío desde el control mientras espera, resumen de resultado parcial y mensaje de resultado sin confirmar ante un error de red.
- [x] 2.2 **P0 · Integración.** Después de 2.1, probar con datos sintéticos una obra completada, una pausada y una con fallo. Repetir la corrida y comprobar también una coincidencia con el tick: SQLite conserva avisos y consultas sin duplicados y el plan requiere las aprobaciones vigentes. Registrar evidencia o escalar cualquier cambio de alcance necesario.
- [x] 2.3 **P0 · Revisión.** Después de 2.2, aplicar `verificar-interfaz` en celular y escritorio con capturas revisadas y `failing: 0`. Actualizar la definición funcional y las referencias de arquitectura según la implementación, ejecutar la validación estricta de OpenSpec y revisar el diff.

- **2.1.** El servidor de `/admin` entregó el permiso correcto para dos cuentas de administración y aplicó el bloqueo a terreno y a la sesión ausente. Una prueba local del componente con el cliente API y red simulada comprobó un único POST durante la espera, el resumen parcial y la recuperación tras un corte.
- **2.2.** La prueba de [integración](../../../../packages/app-web/src/lib/auth/daily-analysis-handler.test.ts) hizo coincidir ambas activaciones con un modelo controlado. Los resultados fueron 1 completada, 1 pausada y 1 fallida. Al repetir, SQLite conservó tres avisos, una consulta y los tres planes en versión 1. La obra pausada quedó sin avisos y no se registraron decisiones. La suite del agente comprobó los bloqueos del principal técnico y las conformidades humanas.
- **2.3.** Playwright con Chromium midió `/admin` en 320, 390, 768, 1024 y 1440 px y en modo claro y oscuro. Pasaron 100 mediciones con `failing: 0` y se revisaron 40 capturas a 390 y 1440 px. Con sesiones sintéticas y respuestas controladas se verificaron los estados de espera, resultado, error y permisos, además de un solo envío, reintento manual y cierre de sesión. Pasaron 22 pruebas web, lint, tipado, tokens y la validación estricta de OpenSpec. Definición funcional, diccionario y Mermaid revisados. La vista HTML de arquitectura conserva el desfase previo de scheduler y Kapso.
