# Tasks

## 1. Ruta y permisos

- [ ] 1.1 **P0 · API y autenticación.** Tras acordar el alcance, añadir el permiso global explícito en `lib/auth` y compartir la invocación de servidor del lote entre ambas rutas. Probar sesión válida, sesión vencida, cargo incorrecto, administrador sin permiso, origen ajeno y configuración vacía. Cada rechazo debe evitar la ejecución.
- [ ] 1.2 **P0 · API y contratos.** Después de 1.1, conectar el POST de administración y validar el cuerpo vacío y los tres totales de la respuesta. Demostrar que la ruta interna conserva su propia autenticación y que el disparador por obra sigue operando por separado.

## 2. Panel y verificación

- [ ] 2.1 **P0 · Web.** Después de 1.2, añadir «Analizar todas las obras» a `/admin` con `lib/api`, componentes existentes y tokens. Comprobar visibilidad por permiso, un solo envío desde el control mientras espera, resumen de resultado parcial y mensaje de resultado sin confirmar ante un error de red.
- [ ] 2.2 **P0 · Integración.** Después de 2.1, probar con datos sintéticos una obra completada, una pausada y una con fallo. Repetir la corrida y comprobar también una coincidencia con el tick: SQLite conserva avisos y consultas sin duplicados y el plan requiere las aprobaciones vigentes. Registrar evidencia o escalar cualquier cambio de alcance necesario.
- [ ] 2.3 **P0 · Revisión.** Después de 2.2, aplicar `verificar-interfaz` en celular y escritorio con capturas revisadas y `failing: 0`. Actualizar la definición funcional y las referencias de arquitectura según la implementación, ejecutar la validación estricta de OpenSpec y revisar el diff.
