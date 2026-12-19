# Design

## Context

`packages/db` usa SQLite con Prisma. El contrato v1.1 define seis `CANONICAL_ROLES` y un directorio de actores. Los datos de P-TAB identifican a Ana como `ACT-ADMIN` y a Carla como `ACT-TERRENO`.

## Goals / Non-Goals

**Goals:**

- Resolver la misma identidad para mostrar permisos y atribuir acciones al registro.
- Preservar cuentas durante el reinicio de la obra sintética.

**Non-Goals:**

- Autenticación apta para producción o alta de usuarios desde la interfaz.
- Habilitar acceso web a los otros cuatro roles.

## Decisions

- Guardar cuentas y sesiones en SQLite. Cargar una cuenta por rol canónico de forma repetible. Asociar actores existentes del directorio y coordinar con S0 el actor sintético de compras. La carga no sobreescribe credenciales cambiadas.
- Guardar la sesión en la base con vencimiento y un identificador opaco en cookie. Cada petición resuelve la cuenta vigente en servidor. Cerrar sesión revoca el registro.
- Mantener una política fija del servidor. `admin` accede al historial y controles. `site_manager` accede a su bandeja y decisiones de propuesta. Los otros roles no obtienen sesión. El contexto devuelto a la interfaz incluye identidad y permisos, nunca contraseña o identificador de sesión.
- Construir actor, rol y obra de las operaciones desde la sesión. Los datos de actor enviados en cuerpos legados no conceden permisos. Mantener validaciones de dominio de pausa, revisión y doble conformidad.
- Para entradas de proveedor y subcontratista, usar actores sintéticos mediante el entorno de prueba controlado del dominio y declararlas como simulación.

## Risks / Trade-offs

- La contraseña queda legible en la base. Usar solo credenciales sintéticas de demostración y evitar mostrarlas en registros o respuestas.
- El plan actual usa cinco cargos en chat. Acordar el modo de ensayo de proveedor y subcontratista antes de integrar la sesión.

## Migration Plan

Agregar tablas y carga inicial cuando S0 provea el directorio. Verificar base nueva y existente. El reinicio de P-TAB no borra cuentas ni sesiones.
