# Tasks

Prioridad P0 propuesta. Responsables sugeridos pendientes de acuerdo.

## 1. Cuentas

- [x] 1.1 Nico (S0), con Seba, acordar referencias a actores y persistir las seis cuentas con correos electrónicos sintéticos únicos y sus sesiones. Verificar carga repetida sin duplicados y preservación al reiniciar P-TAB.
- [x] 1.2 Mike, con 1.1, implementar inicio de sesión con correo electrónico y contraseña, cierre y revocación. Verificar acceso de Ana y Carla, rechazo de correo desconocido o contraseña incorrecta y de las credenciales válidas de los otros cuatro roles.

- [x] 1.3 Mike, tras 1.2, enlazar FormularioLogin v1 desde la portada y aplicar la guía de diseño y los tokens existentes. Verificar obra sintética visible, envío, rechazo uniforme, reintento, aviso de sesión terminada y confirmación de ingreso con sesión activa. Esta tarea no depende del selector ni del panel de `add-case-zero-backoffice`. Comprobar teclado, foco, pantalla pequeña y ambos temas.

## 2. Autorización

- [x] 2.1 Mike con Nico y Seba, tras 1.2, derivar identidad de la sesión y comprobar permisos en servidor para lectura, carga y reinicio de la obra sintética mediante las API disponibles. Verificar rechazo sin sesión, por rol incorrecto, obra ajena e intento de suplantación, y atribución correcta al registro. La pausa y aprobación de propuestas se verifican con S4/S5 en `coordinate-material-shortage`.
- [x] 2.2 Vichi con dueños de S3/S4, probar respuesta inédita y conformidad con actores sintéticos controlados. Registrar simulación y verificar que ninguna sesión del panel puede actuar como proveedor o subcontratista.
