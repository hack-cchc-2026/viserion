# Design

## Context

`POST /api/internal/daily-analysis` autentica al scheduler y llama a `procesarAnalisisPreventivoDiario`. Administración ya tiene controles de la obra activa en `/admin`; su permiso para administrar esa obra no acredita acceso global. El botón debe expresar que actúa sobre todas las obras.

## Goals / Non-Goals

**Goals:**

- Iniciar inmediatamente el mismo lote del scheduler desde Administración y mostrar el resultado de la solicitud.
- Autorizar la operación global en el servidor y mantener separados el rol humano que inicia la corrida y el principal técnico que ejecuta el análisis.

**Non-Goals:**

- Cambiar la recurrencia BullMQ, la revisión manual de una obra o el flujo de aprobaciones.
- Añadir historial de corridas, editar el horario, incorporar persistencia o habilitar nuevos canales de envío.

## Decisions

1. **Permiso y origen.** Proponer una lista de `actorId` autorizados en configuración exclusiva del servidor. Cada solicitud exige un actor de sesión válido con rol `admin`, presente en la lista, y una petición del mismo origen verificado por el servidor. Con la lista vacía se deniega el disparador. `DemoAccount.actorId` es único en `schema.prisma` y proviene de la sesión. La vista recibe un permiso booleano para mostrar el botón, y el servidor vuelve a verificarlo en cada activación.
2. **Ruta y ejecución.** El botón usa `POST /api/admin/daily-analysis` con cuerpo JSON estricto `{}`. Tras validar sesión, origen y entrada, la ruta usa el mismo servicio de lote que la ruta interna, sin reenviar cookies ni enviar el secreto del scheduler al cliente. El servidor selecciona todas las filas `Work` de `schema.prisma`. Para las acciones de dominio usa el principal técnico existente, sujeto a RN9, RN13, RN14 y RN18.
3. **Intercambio.** Reutilizar el esquema de entrada y validar el resultado de dominio por obra con `v1.1.schemas.ts` y sus tipos en `packages/db/src/contracts/v1.1.ts`. Adaptar esa respuesta a un esquema de administración con tres totales enteros no negativos, `completed`, `paused` y `failed`. La interfaz recibe totales de esta ejecución y conserva su acceso actual a los detalles de la obra. `Work` aporta obra y pausa; `InternalNotice` y `AuditEventRecord` conservan los efectos existentes. El resumen HTTP no se persiste.
4. **Panel.** Añadir un botón y reutilizar los componentes y tokens de estado de Administración. Mientras espera, impedir envíos repetidos desde el control. Mostrar el resumen con los fallos parciales distinguibles del error general. Si hay una interrupción de red, mostrar un resultado sin confirmar. Evitar reintentos automáticos de la mutación.

## Risks / Trade-offs

- La llamada espera un lote secuencial y puede superar el tiempo disponible del servidor. Para el caso cero se usa la espera del lote existente. La interfaz informa el resultado sin confirmar ante un corte.
- El tick y una solicitud manual pueden coincidir. Verificar en SQLite que el mecanismo persistente existente conserva un aviso y una consulta por revisión, y que el plan queda pendiente de decisiones humanas. Si la evidencia descubre un problema de concurrencia que exige coordinación nueva, revisar el alcance antes de implementar ese mecanismo.
