<!-- Generado por docs/arquitectura/sincronizar.mjs desde reagenda.json: no editar a mano. -->
# Leadway: partidas en tiempo y forma

Arquitectura propuesta de Leadway. Fuente: [reagenda.json](reagenda.json). Vista interactiva: [prototypes/arquitecturas/reagenda.html](../../prototypes/arquitecturas/reagenda.html).

```mermaid
flowchart LR
  subgraph B0["Nuestro código · monorepo Next.js"]
    bandeja[/"Tablero y bandejas<br/><small>Partidas, avance, alertas por rol</small>"/]
    chat[/"Chat propio<br/><small>Una conversación por rol</small>"/]
    orq["Orquestador<br/><small>Bucle acotado con 6 tools; revisa pausa</small>"]
    motor["Motor de reglas<br/><small>Cobertura por bloque, avance y frentes</small>"]
    interp["Intérprete<br/><small>Agente con tools y validación Zod</small>"]
    canal["Canal<br/><small>Mensajería interna por rol y WhatsApp del proveedor</small>"]
    db[("SQLite<br/><small>Partidas, asignaciones, OC, stock, registro</small>")]
  end
  reloj["Reloj diario 7:00<br/><small>O botón revisar</small>"]
  claude(["Claude API<br/><small>Servicio externo</small>"])
  kapso(["Kapso · WhatsApp<br/><small>Servicio externo; consulta y respuesta del proveedor</small>"])
  admin(["Administrador de obra<br/><small>Dueño; configura y pausa</small>"])
  jefa(["Jefe de terreno<br/><small>Aprueba o corrige; carga el parte diario</small>"])
  compras(["Abastecimiento<br/><small>Recibe aviso de OC faltante</small>"])
  prov(["Proveedor<br/><small>Responde en vivo por WhatsApp; sin usuario en la app</small>"])
  sub(["Subcontratista<br/><small>Confirma su cuadrilla; avisa recepciones</small>"])
  bodega(["Jefe de bodega<br/><small>Recibe el aviso de cada recepción</small>"])
  csv(["CSV sintéticos<br/><small>Obra de ejemplo, formato ERP</small>"])
  reloj ==>|"1 revisar"| orq
  orq ==>|"1·5 calcular"| motor
  orq -->|"2 preguntar"| canal
  canal -->|"2 enviar"| chat
  canal -->|"2 consulta OC por WhatsApp"| kapso
  kapso -->|"2 consulta OC"| prov
  chat -->|"2 aviso sin OC"| compras
  chat -->|"2·8 pide aviso o propone cambio"| sub
  prov ==>|"3 70 de 120"| kapso
  kapso ==>|"3 webhook firmado"| canal
  sub -->|"3·8 avisa recepción o confirma"| chat
  chat -->|"3·8 mensaje recibido"| canal
  chat -->|"3 llegada prevista"| bodega
  orq ==>|"4 entender"| interp
  interp -->|"4 texto a datos"| claude
  orq ==>|"6 opciones"| bandeja
  bandeja -->|"6 alerta"| jefa
  jefa ==>|"7 aprueba o corrige"| bandeja
  bandeja -->|"7 decisión"| orq
  orq -->|"8 versión y registro"| db
  jefa -->|"parte diario"| bandeja
  admin ==>|"configura o pausa"| bandeja
  csv -.->|"seed"| db
  linkStyle 9,17,21 stroke:#f5a524,stroke-width:3px
  classDef externo stroke-dasharray:4 3
  class claude,kapso,admin,jefa,compras,prov,sub,bodega,csv externo
```

Leyenda: `==>` flujo principal, `-.->` carga inicial, óvalo = actor o servicio externo, cilindro = base de datos. La flecha naranja es donde decide una persona.

## Componentes

| id | Nombre | Qué hace | Tipo | Detalle |
|---|---|---|---|---|
| `bandeja` | Tablero y bandejas | Partidas, avance, alertas por rol | frontend |  |
| `chat` | Chat propio | Una conversación por rol | frontend |  |
| `orq` | Orquestador | Bucle acotado con 6 tools; revisa pausa | backend | Route handlers de Next.js + bucle agéntico acotado (maxSteps) sobre 6 herramientas (contactar_proveedores, interpretar_respuesta_proveedor, evaluar_cuadrillas, redistribuir_carga, confirmar_propuesta con compuerta humana de servidor y notificar_usuarios). Comprueba pausa, permisos y vigencia antes de actuar y registra cada invocación. |
| `motor` | Motor de reglas | Cobertura por bloque, avance y frentes | backend | packages/engine: TypeScript puro con tests (Vitest). No importa la IA ni la base de datos. |
| `interp` | Intérprete | Agente con tools y validación Zod | backend | packages/agent: Claude mediante el AI SDK de Vercel (ai + @ai-sdk/anthropic) con herramientas acotadas y salida estructurada validada por Zod. En interpretar_respuesta_proveedor la validación determinista exige respaldo en el texto y pide aclaración si es ambiguo en vez de adivinar. |
| `canal` | Canal | Mensajería interna por rol y WhatsApp del proveedor | backend | Avisos internos (InternalNotice) y chat propio por rol. Hacia el proveedor: canales/kapso.ts envía por WhatsApp y POST /api/webhooks/kapso recibe su respuesta con firma HMAC, deduplicación y un procedimiento fijo (propuesta add-live-multiuser-chat, enmienda de D5). |
| `db` | SQLite | Partidas, asignaciones, OC, stock, registro | database | Prisma + SQLite. Nada se sobrescribe: cada aprobación crea una versión nueva y todo queda en el registro de auditoría. El esquema queda listo para migrar a Postgres; la migración no entra en la demo. |
| `reloj` | Reloj diario 7:00 | O botón revisar | backend |  |
| `claude` | Claude API | Servicio externo | external |  |
| `kapso` | Kapso · WhatsApp | Servicio externo; consulta y respuesta del proveedor | external |  |
| `admin` | Administrador de obra | Dueño; configura y pausa | external |  |
| `jefa` | Jefe de terreno | Aprueba o corrige; carga el parte diario | external |  |
| `compras` | Abastecimiento | Recibe aviso de OC faltante | external |  |
| `prov` | Proveedor | Responde en vivo por WhatsApp; sin usuario en la app | external |  |
| `sub` | Subcontratista | Confirma su cuadrilla; avisa recepciones | external |  |
| `bodega` | Jefe de bodega | Recibe el aviso de cada recepción | external |  |
| `csv` | CSV sintéticos | Obra de ejemplo, formato ERP | external |  |

## Flujo por paso

El número es el paso del caso en [prototypes/arquitectura.html](../../prototypes/arquitectura.html). `1·5` significa que participa en los pasos 1 y 5.

| Paso | Desde → hacia | Qué pasa | Tipo |
|---|---|---|---|
| 1 | `reloj` → `orq` | revisar | emphasis |
| 1·5 | `orq` → `motor` | calcular | emphasis |
| 2 | `orq` → `canal` | preguntar | normal |
| 2 | `canal` → `chat` | enviar | normal |
| 2 | `canal` → `kapso` | consulta OC por WhatsApp | normal |
| 2 | `kapso` → `prov` | consulta OC | normal |
| 2 | `chat` → `compras` | aviso sin OC | normal |
| 2·8 | `chat` → `sub` | pide aviso o propone cambio | normal |
| 3 | `prov` → `kapso` | 70 de 120 | emphasis |
| 3 | `kapso` → `canal` | webhook firmado | security |
| 3·8 | `sub` → `chat` | avisa recepción o confirma | normal |
| 3·8 | `chat` → `canal` | mensaje recibido | normal |
| 3 | `chat` → `bodega` | llegada prevista | normal |
| 4 | `orq` → `interp` | entender | emphasis |
| 4 | `interp` → `claude` | texto a datos | normal |
| 6 | `orq` → `bandeja` | opciones | emphasis |
| 6 | `bandeja` → `jefa` | alerta | normal |
| 7 | `jefa` → `bandeja` | aprueba o corrige | security |
| 7 | `bandeja` → `orq` | decisión | normal |
| 8 | `orq` → `db` | versión y registro | normal |
| — | `jefa` → `bandeja` | parte diario | normal |
| — | `admin` → `bandeja` | configura o pausa | security |
| — | `csv` → `db` | seed | dashed |

## Límites

- **Nuestro código · monorepo Next.js**: `bandeja`, `chat`, `orq`, `motor`, `interp`, `canal`, `db`. Lo demás es externo.

### Dónde se detiene

- En el paso 6 el agente espera al jefe de terreno.
- Solo propone frentes de la misma especialidad, con material libre y frente liberado.
- Avisar una OC faltante, preguntar por un despacho, pedir un aviso de recepción y recordar el parte diario es autónomo.
- Emitir o aprobar una OC, nunca. La OC del subcontratista no se controla: solo su aviso a bodega.
- Cambiar el plan necesita aprobación del jefe de terreno y conformidad del subcontratista.
- En pausa no envía, no propone y no aplica.

### IA y código

- Claude razona, redacta mensajes, convierte texto en datos y selecciona entre seis herramientas acotadas (contactar_proveedores, interpretar_respuesta_proveedor, evaluar_cuadrillas, redistribuir_carga, confirmar_propuesta y notificar_usuarios).
- Las cuentas (cobertura por bloque horario y avance), la validación determinista de compromisos, la pausa y la compuerta de doble conformidad en confirmar_propuesta las ejecuta código con tests.
