# Proposal

## Why

El caso cero asigna acciones a administración y terreno, pero el selector de cargos del plan no identifica a las personas ni limita sus operaciones. Las cuentas sintéticas y una sesión por usuario permiten demostrar que cada decisión viene del rol responsable.

## What Changes

- Persistir en SQLite una cuenta por rol de `CANONICAL_ROLES`, con correo electrónico sintético único, contraseña sintética en texto plano y referencia al actor.
- Habilitar el inicio de sesión con correo electrónico y contraseña solo para `admin` y `site_manager`, con cierre y revocación de sesión.
- Ofrecer desde la portada pública la pantalla de inicio de sesión de [FormularioLogin v1](../../../../design/ds/componentes/FormularioLogin.md). Este primer incremento termina con una sesión autenticada y una confirmación de acceso; no depende de la selección de obra ni del panel de `add-case-zero-backoffice`, que corresponde al segundo incremento.
- Comprobar en el servidor permisos de lectura, carga y reinicio para las API de obra disponibles en este incremento. Las operaciones de pausa y decisión de propuestas corresponden a `coordinate-material-shortage`.
- Excluir gestión de usuarios, recuperación de contraseña y uso como autenticación de producción.

## Capabilities

### New Capabilities

- `demo-role-access`: cuentas persistentes, sesiones y permisos para el caso cero.

### Modified Capabilities

## Impact

- `packages/db` y S0 para cuentas sintéticas y sesiones; `packages/app-web` para login y protección de las API de obra disponibles. No incluye el selector ni el panel por rol de `add-case-zero-backoffice`, ni las acciones de pausa y propuesta de `coordinate-material-shortage`.
- El plan propone cinco cargos en el chat. Se requiere acordar cómo conservar las entradas de proveedor y subcontratista en el ensayo aunque solo dos roles tengan sesión.
