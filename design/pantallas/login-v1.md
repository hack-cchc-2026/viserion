# Login · móvil y web · v1

Pantalla de inicio de sesión de Leadway en dos formatos: web móvil (390 × 844, Carla) y web de escritorio (1440 × 900, Ana). Está en el canvas "Leadway · flujos" en Claude: el móvil en la página Móvil · Carla y el de escritorio en Desktop · Ana (admin), junto al resto de los flujos. El canvas "Leadway · Login v1" fue la primera versión, solo móvil.

## Escritorio

Dos columnas: a la izquierda, sobre `superficie`, la marca, el titular de la app ("Que ninguna cuadrilla llegue a la obra y no tenga con qué trabajar.", de `page.tsx`) y su bajada; a la derecha, el mismo formulario del móvil, centrado y de 400 px máximo. Bajo 900 px las columnas se apilan. Mismos cuatro estados, con el usuario `ana`.

## Prototipo

En la pantalla inicial, "Entrar" lleva a la bandeja en móvil y al tablero de administración en escritorio.

Se arma con los componentes [FormularioLogin](../ds/componentes/FormularioLogin.md), [CampoTexto](../ds/componentes/CampoTexto.md) y [Boton](../ds/componentes/Boton.md), sobre shadcn/ui (`Field`, `Input`, `Button`, `Alert`).

## Estados

1. **Inicial**: marca, "Iniciar sesión", obra "Edificio Caso Cero (sintético)", campos Usuario y Contraseña vacíos, botón "Entrar".
2. **Error de credenciales**: aviso arriba del formulario: "No pudimos iniciar sesión con esos datos. Revisa tu usuario y contraseña." El usuario se conserva, la contraseña se vacía y su campo queda con borde `lw-red` y `aria-invalid`. El mismo mensaje sirve para credenciales incorrectas y para un rol sin acceso web, para no revelar cuál falló.
3. **Enviando**: campos y botón deshabilitados, botón "Entrando…" con indicador de carga (se detiene con Reducir movimiento).
4. **Sesión terminada**: aviso informativo con ícono `lw-teal`: "Tu sesión terminó. Inicia sesión de nuevo." Se muestra al cerrar sesión o cuando la sesión vence.

## Decisiones

- Campos y botón de 48 px de alto (no los 36 px de shadcn) para uso con el dedo en terreno.
- Borde de campo más marcado que `border-input` (texto al ~47 %, unos 3:1 contra el fondo) para que se vea bajo mala luz. Si se acepta, `--input` en `design/shadcn/tema-shadcn.css` sube a ese valor.
- Nunca se muestran contraseñas, ni las de demostración.
- Modo claro y oscuro: el canvas muestra las cuatro pantallas en ambos modos. El oscuro usa la propuesta v2 (`design/tokens/tema-oscuro-v2.css`): superficie `#1e293b`, error en `estado-critico` (`#f87171`, 6,5:1) e información en `acento` (`#2dd4bf`).

Fuente: `openspec/changes/add-demo-role-login/specs/demo-role-access/spec.md` y `design.md`.
