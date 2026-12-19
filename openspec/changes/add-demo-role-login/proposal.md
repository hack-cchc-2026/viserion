# Proposal

## Why

El caso cero asigna acciones a administración y terreno, pero el selector de cargos del plan no identifica a las personas ni limita sus operaciones. Las cuentas sintéticas y una sesión por usuario permiten demostrar que cada decisión viene del rol responsable.

## What Changes

- Persistir en SQLite una cuenta por rol de `CANONICAL_ROLES`, con nombre de usuario único, contraseña sintética en texto plano y referencia al actor.
- Habilitar inicio de sesión solo para `admin` y `site_manager`, con cierre y revocación de sesión.
- Comprobar en el servidor permisos de lectura y acción para la obra del caso cero.
- Excluir gestión de usuarios, recuperación de contraseña y uso como autenticación de producción.

## Capabilities

### New Capabilities

- `demo-role-access`: cuentas persistentes, sesiones y permisos para el caso cero.

### Modified Capabilities

## Impact

- `packages/db` y S0 para cuentas sintéticas, `packages/app-web` para sesión y acceso. Afecta lecturas y acciones de S0, S4 y S5 expuestas en el panel.
- El plan propone cinco cargos en el chat. Se requiere acordar cómo conservar las entradas de proveedor y subcontratista en el ensayo aunque solo dos roles tengan sesión.
