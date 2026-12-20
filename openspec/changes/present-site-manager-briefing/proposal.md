# Proposal

## Why

Lo primero que ve el jefe de terreno al entrar es `/obras/[workId]`: un encabezado, el botón «Abrir bandeja y chat» y cuatro tarjetas de partidas con su faltante. La pantalla es estática. No dice qué revisó Leadway, qué hizo por su cuenta ni qué necesita de Carla. Para saberlo hay que ir al chat y apretar «Revisar ahora», así que el valor agéntico del producto, que vigila, consulta y propone, no se ve en el primer minuto de la demo.

El equipo pidió el 2026-12-20 que la primera pantalla sea «más agéntica»: al entrar, Leadway revisa la obra mostrando en vivo lo que va haciendo y luego entrega un informe con opciones. Desde ahí se pasa al chat. También pidió que el diseño sea vistoso. Esto fortalece la demostración funcional verificable y la claridad del pitch ([ficha de bases](../../../docs/investigacion/01-bases-y-estrategia.md)).

**Decisiones de Oscar (2026-12-20):**
- el informe va en `/obras/[workId]`; tras revisar el prototipo, ocupa la pantalla y las tarjetas de partidas pasan a un apartado propio, sin cambiar su información;
- menos información de golpe: el isotipo como mascota, una frase, una decisión y lo demás plegado;
- los pasos nombran a los proveedores en genérico, no a Rosa;
- debe notarse que es un agente y no un chatbot: herramientas visibles que se encienden y una etiqueta con su estado;
- la revisión se ejecuta sola al entrar solo si la obra no tiene revisión en su revisión actual; si ya la tiene, se muestra el informe con «Revisar de nuevo»;
- primero un prototipo navegable con datos sintéticos para revisar el aspecto con Mike y Valentina; después, la implementación.

**Evidencia observada en el repositorio (2026-12-20):**
- La página de la obra es un componente de servidor que muestra `WorkItemsBoard` con `evaluateWorksite` y un enlace por cargo ([page.tsx](../../../packages/app-web/src/app/obras/[workId]/page.tsx)). No llama al agente.
- «Revisar ahora» es `POST /api/reviews` ([route.ts](../../../packages/app-web/src/app/api/reviews/route.ts)). Llama a `revisarPreventivamente` y responde solo `{ newEntries }` (`reviewResponseSchema` en [conversation.schemas.ts](../../../packages/app-web/src/lib/contracts/conversation.schemas.ts)).
- La corrida diaria de las 07:00 usa la misma `revisarPreventivamente` con un principal de servicio (spec vigente [daily-preventive-analysis](../../specs/daily-preventive-analysis/spec.md)). Ninguna de las dos deja un registro explícito de «revisión terminada»: quedan las trazas `tool:*`, los avisos (`InternalNotice`), las consultas y las propuestas, cada uno con su `revision`.
- Avisos, consultas y propuestas ya se deduplican por revisión (`RN9`), y en pausa no se actúa (`RN18`).
- El chat ya transmite los pasos del agente con nombres de obra (`data-paso` en `POST /api/conversation/stream`, [use-agent-stream.ts](../../../packages/app-web/src/hooks/use-agent-stream.ts)).
- La propuesta ya tiene tarjeta con decisiones (`ConversationEntryView`) y ruta (`POST /api/proposals/[proposalId]/decision`).
- El sistema de diseño tiene tokens (`lw-teal`, `lw-amber`, `lw-red`, `lw-green`, `lw-surface`, tipografía de display) y guías de componentes en [design/ds/componentes](../../../design/ds/componentes/). No hay guía ni pantalla para la vista de la obra.

**Hipótesis [R]:** un informe que muestra trabajo real del agente (pasos en vivo, acciones ya hechas y una decisión concreta con su botón) hace evidente en segundos qué automatiza Leadway y qué decide la persona. Sin probar con usuarios.

## What Changes

- **`/obras/[workId]` en dos apartados:** «Leadway», que se abre al entrar y ocupa la pantalla, y «Partidas», con el tablero actual. «Partidas» marca cuando una partida cambió desde la última vez que la persona lo abrió.
- **Informe de Leadway** para el jefe de terreno y administración, minimalista y con el isotipo como mascota:
  - una frase en primera persona con lo principal, por ejemplo «El proveedor respondió. Faltan 50 planchas el jueves y viernes.»;
  - una etiqueta con el estado del agente: trabajando solo, espera tu decisión, esperando a otros, al día, en pausa o revisión incompleta;
  - sus herramientas visibles (Compras, Bodega, Proveedores, Cuadrillas y Avisos), que se encienden cuando las usa. Así se ve que es un agente que actúa y no un chat;
  - la decisión vigente con «Aprobar», «Corregir» y «Preguntar en el chat», usando la ruta de decisiones que ya existe;
  - lo que espera de otros, en una línea, y «Hice N cosas por mi cuenta», plegado;
  - hora de la revisión y su origen.
- **Revisión al entrar, solo si falta:**
  - si la obra no tiene revisión terminada en su revisión actual y el agente no está en pausa, se ejecuta la misma revisión preventiva de «Revisar ahora»;
  - mientras trabaja, Leadway dice en vivo el paso real que está dando, en lenguaje de obra y sin nombrar proveedores;
  - si ya hay revisión, no se llama al modelo y se ofrece «Revisar de nuevo»;
  - en pausa no se ejecuta nada y el informe lo dice;
  - abrir la pantalla dos veces, o en dos pestañas, no ejecuta dos revisiones.
- **Registro de revisión terminada:** al terminar, cada revisión preventiva (al entrar, «Revisar ahora» o la corrida diaria) registra un evento en `AuditEventRecord` con su revisión, origen y hora. Con ese evento se decide si falta revisar y se fecha el informe. No cambia `schema.prisma`.
- **Otros cargos:** ven el informe de la última revisión sin acciones ni revisión automática. Por ahora la vista de la obra la usan sobre todo terreno y administración.
- **Diseño:**
  - todo valor visual sale de `tokens.css`, en modo claro y oscuro, con diseño primero para celular;
  - la animación respeta la preferencia de reducir movimiento;
  - guías nuevas `InformeAgente` y `HerramientasAgente` en `design/ds/componentes/` y la pantalla en `design/pantallas/`;
  - las tarjetas de partidas no cambian: pasan al apartado «Partidas».
- **Prototipo navegable** en `prototypes/leadway-informe.html`, con datos sintéticos del caso cero: revisión en vivo, espera al proveedor, propuesta, corrección, espera al subcontratista, plan v2, pausa y error, en celular y escritorio y en modo claro y oscuro. Ya tuvo tres iteraciones con Oscar y se revisa con Mike y Valentina antes de implementar.

**Fuera de alcance:**
- cambiar la revisión preventiva, sus reglas o la corrida de las 07:00;
- aprobar o aplicar cambios sin las dos conformidades humanas (`RN13`, `RN14`);
- un modelo de persistencia nuevo para el informe;
- rediseñar `/chat`, `/admin` o el inicio de sesión;
- notificaciones fuera de la aplicación.

## Capabilities

### New Capabilities
- `site-briefing`: informe de la obra al entrar. Cubre cuándo se revisa sola, qué muestra mientras trabaja, el contenido del informe, las acciones según el cargo y el comportamiento en pausa.

### Modified Capabilities
- `daily-preventive-analysis`: la corrida diaria registra su revisión terminada, para que el informe la reconozca y no repita la revisión al entrar.

## Impact

- **`packages/agent`:**
  - `revisarPreventivamente` acepta un aviso de avance por paso y registra la revisión terminada;
  - función nueva que arma el informe desde SQLite: avisos, consultas, propuestas, conformidades y el evento de revisión;
  - tabla única que asigna cada fase y herramienta a su grupo visible.
- **`packages/app-web`:**
  - rutas `GET /api/briefing` (informe vigente) y `POST /api/briefing/review` (revisión al entrar, transmitida con pasos);
  - contrato Zod nuevo `briefing.schemas.ts`;
  - componentes `WorksiteViews`, `AgentBriefing`, `AgentMascot` y `AgentTools`, hook con React Query y datos de prueba en `lib/api/mock`;
  - la marca de cambios de «Partidas» se guarda en el navegador (`localStorage`), sin persistencia nueva;
  - cambios en `obras/[workId]/page.tsx`. La pantalla es de Mike y se acuerda con él.
- **Persistencia:** sin cambios en [schema.prisma](../../../packages/db/prisma/schema.prisma). El evento de revisión terminada es un `AuditEventRecord` (categoría `control`, acción `revision_terminada`).
- **Diseño:** guías y pantalla nuevas en `design/`, y prototipo en `prototypes/`.
- **Costo:** solo se llama al modelo cuando falta la revisión o alguien pide «Revisar de nuevo».
- **Dependencias:** ninguna nueva. Se reutilizan `ai` y `@ai-sdk/react` de `add-live-multiuser-chat`.
