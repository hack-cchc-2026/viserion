# Design

## Context

El inicio de sesión vive en `packages/app-web/src/app/iniciar-sesion`. `LoginForm` envía correo y contraseña a la acción de servidor `signIn` (`lib/auth/actions.ts`), que llama a `createDemoSession` de `@reagenda/db/s0`. Esa función compara la contraseña guardada en `DemoAccount` y rechaza cuentas sin `loginEnabled` o con rol de proveedor. `listDemoAccounts` ya lista cuentas sin contraseña. La página es dinámica porque lee la cookie de sesión.

Persistencia: `DemoAccount` en [schema.prisma](../../../packages/db/prisma/schema.prisma) (`email`, `password`, `role`, `roleLabel`, `personaName`, `organization`, `loginEnabled`). No hay contrato de intercambio en [v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) para el inicio de sesión: los datos viajan de un componente de servidor a uno de cliente como props, sin API.

## Goals / Non-Goals

**Goals:**

- Entrar con un clic usando exactamente el camino y las validaciones del formulario.
- Con la variable apagada, que la página no exponga datos de cuentas.

**Non-Goals:**

- Una acción de inicio de sesión sin contraseña.
- Una API para listar cuentas.
- Un "modo demo" general: la variable controla solo esto.

## Decisions

1. **Reutilizar `signIn` con correo y contraseña ocultos por opción.** Cada tarjeta es un botón de envío dentro de un formulario con esos dos campos ocultos, conectado a la misma acción. Alternativa descartada: una acción `signInAsDemo(accountId)` sin contraseña. Evita enviar contraseñas al navegador, pero abre una segunda forma de entrar que el servidor tendría que proteger por separado. Las contraseñas son sintéticas y solo llegan al navegador con la variable encendida.
2. **Leer las opciones desde la base, no desde `DEMO_ACCOUNTS_SEED`.** Nueva función en `packages/db/src/s0` que devuelve las cuentas con `loginEnabled` y rol distinto de proveedor, con su contraseña. Así lo que se muestra coincide con lo que el servidor acepta, aunque una cuenta cambie después del seed. Se exporta solo para este uso y `listDemoAccounts` sigue sin contraseñas.
3. **Variable de servidor leída en cada solicitud desde `lib/auth`.** `isDemoLoginEnabled()` devuelve `process.env.LEADWAY_DEMO_LOGIN === "true"`. No lleva prefijo `NEXT_PUBLIC_`, así que no entra al paquete del navegador. La página llama a la base solo si está encendida y pasa las opciones como props.
4. **Interfaz.** El formulario de correo y contraseña va arriba y siempre visible: el inicio de sesión normal no depende de la variable. Debajo, un separador "o" y la sección "Entra con un cargo de la demo", con tarjetas en dos columnas. Cada tarjeta mide al menos 56 px y muestra a la izquierda un ícono por cargo (`lucide-react`) y, a la derecha, el cargo en negrita como dato principal y el nombre debajo. La organización va en el nombre accesible y en el texto que aparece al pasar el mouse, para que las tres filas de tarjetas quepan bajo el formulario en celular. Es un botón con nombre accesible "Entrar como Jefe de terreno: Carla, Constructora Viserion". Mientras se envía, todas las opciones quedan deshabilitadas y el ícono de la elegida cambia por el indicador de carga. Colores y espacios salen de los tokens de diseño.

## Risks / Trade-offs

- [Alguien enciende la variable en un ambiente con datos reales] → Apagada por defecto, documentada en `.env.example` como solo para demo, y las cuentas son siempre sintéticas (`@leadway.test`).
- [Las contraseñas sintéticas quedan visibles en el HTML con la variable encendida] → Aceptado para la demo: ya están en el código del seed y no protegen datos reales.
- [Un error de la base al leer las opciones rompe la pantalla] → Si la lectura falla, la página muestra solo el formulario.

## Migration Plan

1. Desplegar con la variable sin definir: la pantalla queda igual.
2. Para la demo, definir `LEADWAY_DEMO_LOGIN=true` en Coolify y reiniciar o redesplegar (requiere autorización).
3. Para volver atrás, poner `false` y reiniciar. No hay cambios de datos.
