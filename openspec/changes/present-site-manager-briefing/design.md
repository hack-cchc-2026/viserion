# Design

## Context

La motivación está en proposal.md (Why). Estado actual relevante:

- **Revisión preventiva.** `revisarPreventivamente` ([revision-preventiva.ts](../../../packages/agent/src/orquestador/revision-preventiva.ts)) hace tres fases: despacho de P-TAB (`reviewPtabDispatch`), restricciones de compra y recepción (`reviewSupplyRestrictions`) y el bucle agéntico acotado (`revisarObra` con herramientas). La usan «Revisar ahora» (`POST /api/reviews`) y la corrida diaria (`procesarAnalisisPreventivoDiario`). No informa avance ni registra que terminó.
- **Registros que ya existen.** Lo que el agente hizo queda en SQLite con su `revision`:
  - avisos en `InternalNotice`;
  - consultas (`consultar_proveedor`) y envíos por WhatsApp (`envio_whatsapp`) en `AuditEventRecord`;
  - trazas `tool:*`;
  - propuestas en `AlternativeProposalRecord`;
  - decisiones y conformidades en `DecisionEventRecord`.
  `construirConversacion` ya reconstruye todo esto para el chat.
- **Vista de la obra.** `/obras/[workId]` es un componente de servidor con `WorkItemsBoard`. No llama al agente ni consulta periódicamente.
- **Mostrar pasos.** El chat ya transmite pasos con el protocolo *UI message stream* del AI SDK (`data-paso`) y los traduce a lenguaje de obra (`stepLabel` en [agent-stream-view.ts](../../../packages/app-web/src/hooks/agent-stream-view.ts)).
- **Producción.** Un contenedor Node en Coolify con SQLite en un volumen. Hay una sola instancia.

## Goals / Non-Goals

**Goals:**
- Pasos en vivo que correspondan a lo que la revisión hace, sin animaciones inventadas.
- Un informe derivado de registros persistidos, que se reconstruye igual tras un reinicio.
- No más de una revisión simultánea por obra, y ninguna llamada al modelo si ya hay revisión.
- Diseño cuidado y coherente con el sistema de diseño, validado con un prototipo antes del código.

**Non-Goals:**
- Cambiar qué hace la revisión preventiva o sus herramientas.
- Coordinar revisiones entre varias instancias: producción tiene una.
- Un historial de informes anteriores; solo se muestra el vigente.

## Decisions

### 1. Evento `revision_terminada` en `AuditEventRecord`
- **Decisión:** al terminar con éxito, `revisarPreventivamente` registra un evento con:
  - `category: "control"`, `action: "revision_terminada"`;
  - la `revision` de la obra al cerrar y `occurredAt` con la hora simulada (`siguienteInstante`);
  - `evidenceJson` con `origin`: `daily` (corrida diaria), `entry` (revisión al entrar) o `manual` («Revisar ahora»);
  - los contadores (consultas, compromisos, propuestas y avisos).
  No se registra si la obra está en pausa ni si la revisión falla.
  - Ajuste de implementación (2026-12-20): una revisión que falla registra `revision_fallida`, con la misma forma y el motivo. De ahí sale el estado «revisión incompleta», que el informe necesita reconstruir tras un reinicio. En pausa no se escribe ninguno de los dos. Si dos corridas simultáneas calculan el mismo `eventId`, se usa el número siguiente; un error al registrar el cierre no da por fallida una revisión ya hecha.
- **Para qué sirve:** «falta revisar» es la ausencia de `revision_terminada` para `Work.revision` actual. El informe toma de ahí la hora y el origen.
- **Alternativa descartada:** inferir la revisión desde las trazas `tool:*` o los avisos. Una revisión sin hallazgos no deja traza distinguible, y una corrida fallida puede dejar trazas parciales.
- **Alternativa descartada:** un modelo Prisma nuevo. Agrega una migración para un dato que cabe en el historial.

### 2. Aviso de avance inyectable (`alAvanzar`)
- **Decisión:** `revisarPreventivamente` recibe un `alAvanzar?: (paso: PasoRevision) => void` opcional. Lo llama:
  - al empezar cada fase fija: `despacho`, `suministros`, `agente`, más `avisos_internos` si `suministros` creó avisos;
  - cada vez que el bucle registra una traza de herramienta, mediante un gancho en el contexto del ejecutor junto a `registrarTrazaTool`, con el nombre de la herramienta.
- **Grupos de herramientas:** `packages/agent` exporta `grupoDelPaso(paso)`, una tabla única que asigna cada fase y herramienta a un grupo visible. La usan la ruta y las pruebas:

  | Grupo | Fases y herramientas |
  |---|---|
  | Compras | fase `suministros` (órdenes de compra) |
  | Bodega | fase `despacho` y recepciones de `suministros` |
  | Proveedores | `contactar_proveedores`, `interpretar_respuesta_proveedor` |
  | Cuadrillas | `evaluar_cuadrillas`, `redistribuir_carga`, `confirmar_propuesta` |
  | Avisos | `notificar_usuarios` y avisos internos creados por `suministros` |

  Una herramienta nueva sin grupo hace fallar una prueba: la tabla no se queda atrás.
- **Cliente:** muestra la frase del paso con la tabla de nombres de obra del chat, ampliada con las fases fijas, y enciende el grupo que viene en el paso.
- **Por qué:** los pasos salen de la ejecución real. La corrida diaria y «Revisar ahora» no pasan `alAvanzar` y no cambian.
- **Alternativa descartada:** cambiar la revisión a `streamText`. La revisión no necesita texto progresivo, solo avance.
- **Alternativa descartada:** pasos cronometrados en el cliente, como hoy en `AgentWorkingMessage`. Mostrarían pasos que quizás no ocurrieron.

### 3. Rutas y contrato
- **`GET /api/briefing`:** devuelve el informe vigente de la obra de la sesión, validado con `briefingSchema` (`lib/contracts/briefing.schemas.ts`):
  - `status`: `listo`, `falta_revisar`, `revisando` o `pausado`;
  - `agentState`: `espera_decision`, `esperando_otros`, `al_dia`, `pausado` o `incompleta`, calculado para el cargo de quien mira. «Trabajando solo» sale de `status: revisando` o de la revisión en vivo, no de un `agentState`;
  - `toolsUsed[]`: grupos usados desde la última carga o reinicio: los `groups` de cada `revision_terminada`, las trazas `tool:*` y `calcular_faltante` o `proponer_alternativa` (Cuadrillas) de la respuesta del proveedor procesada fuera de una revisión;
  - `workItemsVersion`: huella de estado y faltante de cada partida, para la marca de cambios de «Partidas»;
  - `reviewedAt`, `origin`, `revision` y `planVersion`;
  - `say` y `detail`: la frase en primera persona y su detalle, ya sin códigos internos;
  - `shortageCount` y `atRiskCount`, con las mismas partidas que el tablero;
  - `done[]` con `{ id, kind: aviso | consulta | respuesta | propuesta | plan, text, detail, delivery: enviado | fallido | null, occurredAt }`, del más reciente al más antiguo, sin repetidos y con un máximo de 8;
  - `decision`: la propuesta vigente, o `null`, con `{ proposalId, workItemName, fromFront, toFront, toFrontId, blocks[], canAct }`;
  - `waiting[]` con `{ kind: proveedor | conformidad | terreno, text }`;
  - `canReview`: si el cargo puede pedir una revisión.
  Lo calcula `construirInforme` de `packages/agent` sobre los mismos registros que `construirConversacion`, y la ruta le suma `revisando` y `canReview`.
  - Ajuste de implementación (2026-12-20): la pantalla muestra una sola decisión, así que el contrato trae una `decision` aplanada en vez de `decisions[]` con `proposalEntrySchema`; las acciones siguen pasando por la ruta de decisiones del chat.
- **`POST /api/briefing/review`:** solo `site_manager` y `admin` (`canReviewWorksite`):
  - en pausa responde 409;
  - si hay otra revisión de la obra en curso, responde 409 con `revisando`;
  - si no, ejecuta `revisarPreventivamente({ origin: "entry" | "manual", alAvanzar })` y responde un *UI message stream* con partes `data-paso` (`{ step, text, group }`) y una parte final `data-fin` (`{ ok, error? }`);
  - la revisión termina y se registra aunque el cliente cierre la pestaña (`after()`).
- **Decide el cliente:** al cargar, si `status === "falta_revisar"` y el cargo puede revisar, llama a `POST /api/briefing/review`. «Revisar de nuevo» usa la misma ruta.
- **Lectura del flujo:** el cliente lee el *stream* con `parseJsonEventStream` y `uiMessageChunkSchema` de `ai`, sin `useChat`, porque no hay conversación. Toma solo `data-paso` y `data-fin`, los valida con `briefing.schemas.ts` y al cerrar invalida informe, conversación y bandeja. Ajuste de implementación: `readUIMessageStream` arma un mensaje acumulado y obligaría a calcular diferencias para saber qué paso es nuevo.
- **Contrato y persistencia:** `briefingSchema` es intercambio puro, sin modelo dedicado. Cada campo se relaciona con su origen en [schema.prisma](../../../packages/db/prisma/schema.prisma) en la tarea de contrato, y reutiliza `proposalEntrySchema` y esquemas de [v1.1.schemas.ts](../../../packages/app-web/src/lib/contracts/v1.1.schemas.ts) donde corresponde.

### 4. Una revisión por obra a la vez
- **Decisión:** un candado en memoria del proceso en `packages/app-web/src/lib/briefing/`: `review-registry.ts` es puro y probado (consulta y registro sin esperas de por medio) y `review-runner.ts` lo conecta con la revisión. Mientras hay una revisión, `GET /api/briefing` responde `revisando` y la otra pestaña consulta cada 3 s hasta ver `listo`.
- **Nota de ensayo:** sin consultas pendientes, una revisión local dura unos 50 ms y SQLite responde de forma síncrona, así que dos `POST` seguidos no llegan a cruzarse. El candado actúa cuando la revisión espera al modelo por red.
- **Por qué:** producción tiene una sola instancia. La deduplicación por revisión ya evita avisos y consultas duplicados aun si hubiera una carrera.
- **Alternativa descartada:** un candado persistente con un `AuditEventRecord` de inicio. Necesita expiración si el proceso muere a mitad de camino y complica el reinicio.

### 5. Página de la obra: informe de cliente sobre datos de servidor
- **Decisión:** `page.tsx` sigue siendo de servidor (`requireSession` y datos del tablero) y monta `WorksiteViews`, un componente cliente con dos apartados accesibles (`role="tablist"`): «Leadway», con `AgentBriefing`, y «Partidas», con el `WorkItemsBoard` actual sin cambios. `AgentBriefing` usa `useBriefing` (React Query, `lib/api/briefing.ts`) y `useProposalDecision` para «Aprobar» y «Corregir».
  - «Corregir» abre el mismo diálogo de motivo que la tarjeta de propuesta del chat.
  - «Preguntar en el chat» navega a `/chat`.
- **Actualización:** consulta periódica de 3 s mientras haya `waiting[]` o `status === "revisando"`, igual que `shouldPollConversation`.
- **Datos de prueba:** `lib/api/mock` devuelve informes sintéticos por estado para trabajar la interfaz sin modelo.

### 6. Diseño visual y movimiento
Referencia: el prototipo `prototypes/leadway-informe.html`, revisado por Oscar.
- **Apartado «Leadway», a pantalla completa y centrado:**
  - **Mascota:** el isotipo de Leadway (`AgentMascot`). El ánimo se expresa solo con movimiento de sus piezas:
    - trabajando: las barras van y vienen y la del medio busca el corchete, con un halo `lw-teal`;
    - listo: la barra del medio entra al corchete;
    - espera tu decisión: el corchete pasa a `lw-amber` y la barra del medio da toquecitos;
    - en pausa o con error: quieta, en gris o con el corchete en `lw-red`.
  - **Etiqueta de estado:** «Agente · …», con un punto de color y texto, para no depender del color.
  - **Frase:** una sola, en `--font-display`, más una línea secundaria.
  - **Herramientas (`AgentTools`):** cinco píldoras con ícono de `lucide-react`. La activa lleva halo y la usada, un check.
  - **Decisión:** una tarjeta con «Piso 5 norte → Piso 4», los días, «Aprobar» como único botón principal, «Corregir» y el ícono del chat. Solo aparece si hay una propuesta vigente.
  - **Lo demás:** la espera en una línea con un punto que late; «Hice N cosas por mi cuenta» plegado (`details`); la hora y origen, con «Revisar de nuevo» como ícono.
  - **Acceso a «Partidas»:** un enlace con el número de partidas con faltante.
- **Apartado «Partidas»:** el tablero actual sin cambios. Su pestaña lleva la marca de cambios de la decisión 8.
- **Reglas:**
  - colores, tipografía, radios y espaciado solo desde `tokens.css` y `theme.css`, con íconos de `lucide-react` (skill `usar-tokens-diseno`);
  - movimiento con `motion-safe:`; con `prefers-reduced-motion` la mascota queda quieta y no hay halos;
  - diseño primero para celular a 390 px, con objetivos táctiles de al menos 44 px;
  - sin campo para escribir en este apartado: conversar es el chat, aparte;
  - textos en español neutral y primera persona, sin códigos internos, nombres de herramientas ni nombres de proveedores.
- **Documentación:** guías `InformeAgente.md` (mascota, etiqueta, frase, decisión y plegado) y `HerramientasAgente.md` en `design/ds/componentes/`, más `design/pantallas/obra-v1.md`. Cubren los estados revisando, espera de otros, decisión, al día, pausa y error.

### 7. Límites del agente
- El informe solo lee. Las decisiones pasan por `POST /api/proposals/[proposalId]/decision`, con sus validaciones (`RN13`, `RN14`, `RN18`).
- La revisión al entrar es la misma revisión preventiva: no tiene herramientas ni permisos nuevos. Puede enviar la consulta por WhatsApp al proveedor si corresponde, con la deduplicación por revisión (`RN9`).

### 8. Marca de cambios en «Partidas»
- **Decisión:** el cliente guarda en `localStorage`, por obra y actor, la última `workItemsVersion` que vio con «Partidas» abierto. Si la del informe es distinta, la pestaña muestra la marca, que se quita al abrirla.
- **Por qué:** es una ayuda de lectura, no un dato de negocio. No necesita persistencia ni cambios en `schema.prisma`.
- **Alternativa descartada:** comparar `Work.revision`. Cambia también con decisiones que no tocan las partidas y la marca aparecería sin motivo.
- **Alternativa descartada:** guardar en el servidor lo que cada persona vio. Agrega un modelo para algo que no se audita.

## Risks / Trade-offs

- **[La revisión al entrar gasta modelo y puede enviar WhatsApp sin un clic explícito]** → Solo ocurre si no hay revisión para la revisión actual. Es la misma deduplicación que la corrida diaria. El informe dice «Leadway revisó al entrar» para que quede claro.
- **[`Work.revision` cambia con cada respuesta, aprobación o conformidad, y eso dispara una nueva revisión al volver a entrar]** → Es correcto: hay hechos nuevos que evaluar. Si el costo molesta en la demo, se puede pasar a «una revisión por jornada simulada» sin cambiar el contrato del informe.
- **[El candado en memoria no sobrevive a un reinicio a mitad de revisión]** → Tras el reinicio no hay `revision_terminada`, así que la siguiente visita revisa de nuevo. La deduplicación evita duplicados.
- **[La pantalla es de Mike]** → El prototipo y las guías se acuerdan con él antes de tocar `page.tsx`. Los cambios llevan comentarios «Revisión de Oscar para Mike».
- **[La marca de cambios no viaja entre dispositivos]** → Es aceptable para una ayuda de lectura. El informe y el tablero siempre muestran el estado actual.
- **[El informe puede contradecir al tablero de partidas si se leen en momentos distintos]** → Ambos se recalculan al invalidar la consulta tras una decisión o el fin de una revisión. El titular cuenta faltantes con `evaluateWorksite`, igual que el tablero.

## Migration Plan

- Sin migración de datos. Las obras sin `revision_terminada` aparecen como «falta revisar» la primera vez, que es el comportamiento buscado tras un despliegue o un reinicio de obra.
- Para volver atrás basta con retirar `AgentBriefing` de `page.tsx`. Las rutas nuevas y el evento no afectan al resto.

## Open Questions

- Si el administrador también debe ver la revisión automática al entrar o solo el informe. Por ahora se trata igual que terreno, porque ambos pueden «Revisar ahora».
- El texto final de los titulares y de los pasos se ajusta con Valentina sobre el prototipo.
