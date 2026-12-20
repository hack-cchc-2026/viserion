# Tasks

Responsable sugerido: Miguel (app-web y db). Prioridad alta: facilita la demo ante el jurado.

## 1. Datos de acceso rápido

- [x] 1.1 Agregar en `packages/db/src/s0` la lectura de cuentas con acceso web (con `loginEnabled`, sin proveedor) que devuelve correo, contraseña, nombre, cargo y organización, y exportarla desde `@reagenda/db/s0`. Aceptación: prueba en `node --test` que con el seed devuelve Ana, Carla, Diego, Luis, Marta y Paula, y no Rosa; `pnpm --filter @reagenda/db test` en verde.

## 2. Pantalla de inicio de sesión

- [x] 2.1 Agregar `isDemoLoginEnabled()` en `lib/auth` (solo `"true"` enciende) y la carga de opciones en la página. Si la lectura falla, mostrar solo el formulario. Aceptación: prueba unitaria de los valores `true`, `false`, vacío y otro valor; con la variable apagada, el HTML de `/iniciar-sesion` no contiene `@leadway.test`.
- [x] 2.2 Crear el componente de tarjetas en `iniciar-sesion/_components` que envía las credenciales de la opción a `signIn`, con estados de envío y error compartidos con el formulario. Aceptación: con la variable encendida, elegir a Carla lleva a `/obras` con su sesión; `pnpm typecheck` en verde.
- [x] 2.3 Aplicar tokens de diseño y verificar la interfaz en celular y escritorio, modo claro y oscuro. Aceptación: `verificar-interfaz` con `failing: 0` y capturas revisadas. Evidencia (2026-12-20, navegador sin sesión): `verificar-tokens.sh`, `pnpm typecheck` y `pnpm lint` en verde; medición en 320, 390, 768, 1024 y 1440 px sin hallazgos de objetivos táctiles, nombres accesibles, íconos ni comillas; capturas a 390 y 1440 px en claro y oscuro revisadas; la tarjeta de Carla lleva a su panel con su sesión. Las dos alertas de scroll vertical (320×568 y 1024×700) son el desplazamiento normal de un formulario más alto que la ventana, sin elementos ocultos que agranden la página; se aceptan como correctas según el diseño.
- [x] 2.4 Documentar `LEADWAY_DEMO_LOGIN` en `.env.example` como apagada por defecto y solo para demo. Aceptación: el archivo la incluye con valor `false`.

## 3. Cierre

- [x] 3.1 Actualizar `docs/DEFINICION-FUNCIONAL.md` y su registro, revisar el diccionario de reglas y ejecutar `openspec validate --all --strict`. Aceptación: validación en verde y diff revisado.

## Workflow follow-up

- Con autorización, definir `LEADWAY_DEMO_LOGIN=true` en Coolify y desplegar.
- Sincronizar y archivar tras revisión humana.
