<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/marca/leadway-banner-dark-v1.svg">
  <img src="design/marca/leadway-banner-light-v1.svg" alt="Leadway · Agentes para la obra · Hack CChC 2026" width="100%">
</picture>

<p align="center">
  <strong>Equipo Viserion &nbsp; · &nbsp; Hack CChC 2026 &nbsp; · &nbsp; Track 2 — Agentes para la obra</strong>
</p>

<h1 align="center">Anticipar faltantes antes de perder una jornada</h1>

<p align="center">
  Leadway cruza el plan de obra con las entregas y el stock de bodega.<br>
  Si una cuadrilla se queda sin material, propone otro frente y coordina el cambio con terreno.
</p>

<p align="center">
  <a href="https://leadway.donkelab.es"><strong>Abrir Leadway ↗</strong></a> &nbsp; · &nbsp;
  <a href="#caso-de-obra">Caso de obra</a> &nbsp; · &nbsp;
  <a href="#arquitectura">Arquitectura</a> &nbsp; · &nbsp;
  <a href="#ejecutar-la-demo-con-docker-compose">Demo local</a> &nbsp; · &nbsp;
  <a href="#probar-el-motor">Pruebas</a>
</p>

## Caso de obra

**El pedido está completo, pero 50 planchas llegarán un día tarde.** En esta obra ficticia, la cuadrilla de tabiques parte sin stock. Leadway detecta que la orden OC-1043 sigue sin despacho confirmado y pregunta al proveedor por las 120 planchas.

> Podemos mandar 70 el miércoles 23 y las otras 50 el martes 29.

El agente interpreta el mensaje y calcula cuánto material habría al comenzar cada jornada. Una promesa de entrega solo cambia la proyección. Bodega mantiene el saldo físico hasta registrar la recepción.

| Jornada de diciembre | Planchas previstas al inicio | Necesarias | Resultado |
|:---|---:|---:|:---|
| Jueves 24 | 70 | 65 | Quedarían 5 |
| Lunes 28 | 5 | 55 | **Faltarían 50** |

### Cómo se recupera el trabajo del lunes

El motor recomienda el piso 4 porque requiere menos perfiles. Carla, jefa de terreno, advierte que los eléctricos siguen trabajando allí. Leadway descarta ese frente y propone armar la estructura del piso 6 con los perfiles disponibles.

```mermaid
flowchart TD
    A["Carla informa que el piso 4 está ocupado"] --> C["Leadway propone el piso 6"]
    C --> D{"Carla revisa el cambio"}
    D -->|Aprueba| E{"¿Luis confirma la cuadrilla?"}
    D -->|Rechaza| F["Plan v1 · Sin cambios"]
    E -->|Declina| F
    E -->|Confirma| G{"¿Sigue vigente la propuesta?"}
    G -->|Sí| H["Plan v2 · Piso 6 y perfiles reservados"]
    G -->|No| I["Bloquear el cambio y reevaluar"]
    classDef agent fill:#CCFBF1,stroke:#0F766E,color:#134E4A
    classDef person fill:#FEF3C7,stroke:#B45309,color:#78350F
    classDef result fill:#115E59,stroke:#0F766E,color:#FFFFFF
    class C agent
    class A,D,E person
    class H result
```

> [!IMPORTANT]
> **La aprobación de Carla deja el cambio pendiente.** Solo cuando Luis confirma por el subcontratista y la propuesta sigue vigente, Leadway mueve los bloques TB3 y TB4 al piso 6, reserva los perfiles y registra la versión 2 del plan.

## Quién decide en obra

- **Leadway** revisa las partidas de forma programada o a solicitud de administración. Consulta al proveedor, interpreta las respuestas y presenta alternativas con sus restricciones.
- **El motor de reglas** calcula la cobertura y evalúa stock libre, reservas, trabajos previos, disponibilidad del frente y cruces de horario. Los datos desconocidos quedan pendientes de verificación.
- **El jefe de terreno** es responsable de la decisión. Puede corregir, rechazar o aprobar. Cada empresa afectada debe confirmar su cuadrilla antes de aplicar el cambio.

El tablero permite inspeccionar las partidas en riesgo y sus materiales. La bandeja reúne las decisiones pendientes. El historial conserva las acciones y las versiones del plan. El agente no autoriza compras ni sustituciones de material.

## Avance y próximos pasos

El prototipo incluye acceso por cargo, tablero de obra, análisis preventivo, comunicación con proveedores mediante Kapso, cálculo por bloque, propuestas de cambio de frente y registro de decisiones. La demo utiliza datos sintéticos. La programación diaria y los servicios externos requieren configuración adicional.

Para un piloto se necesitan el plan semanal, las órdenes de compra, el inventario con sus reservas y recepciones, los responsables y sus canales autorizados. Quedan pendientes la integración con los sistemas de la constructora y la medición en terreno de horas de cuadrilla recuperadas, tiempo de anticipación y cumplimiento del plan.

## Arquitectura

| Componente | Responsabilidad |
|---|---|
| [Aplicación web](packages/app-web) | Next.js, sesiones por cargo, tablero, bandeja, conversación, historial y API. |
| [Agente](packages/agent) | Interpreta mensajes, coordina herramientas y gestiona la comunicación con proveedores. |
| [Motor](packages/engine) | Calcula faltantes, compara alternativas y valida las condiciones para modificar el plan. |
| [Persistencia](packages/db) | Prisma y SQLite conservan la obra, las decisiones, las reservas y las versiones del plan. |
| [Programador](packages/scheduler) | BullMQ y Redis activan el análisis preventivo diario de las obras. |

El modelo interpreta lenguaje natural. Las reglas de cálculo y autorización se ejecutan en código para que el equipo pueda reproducir cada decisión. Los paquetes conservan el prefijo interno `@reagenda`.

[Definición funcional](docs/DEFINICION-FUNCIONAL.md) · [Reglas de negocio](docs/coding-and-architecture-rules.md) · [Esquema de datos](packages/db/prisma/schema.prisma)

## Ejecutar la demo con Docker Compose

```sh
docker compose up --wait
```

Abre [Leadway en localhost:4820](http://localhost:4820) para explorar el tablero con datos sintéticos. Cada `docker compose up` construye la imagen web con el código actual de `packages/app-web` y reutiliza las capas de Docker que siguen válidas. Para incorporar cambios locales vuelve a ejecutar `up`. `docker compose restart` vuelve a iniciar el contenedor con su imagen actual.

Al arrancar, el contenedor ejecuta `prisma db push` con el esquema actual y, con `LEADWAY_SEED_DEMO=1`, carga las cuatro partidas del caso cero y las cuentas por actor antes de iniciar Next. SQLite usa `/data/reagenda.db` en el volumen `leadway-data`. Para cambiar el puerto local define `LEADWAY_PORT`.

En la portada, elige "Iniciar sesión". Ana, Carla, Paula, Marta, Luis y Diego tienen acceso según su cargo. Rosa representa al proveedor externo y responde por WhatsApp cuando el canal está configurado. Las credenciales sintéticas están en [las cuentas de S0](packages/db/src/s0/demo-accounts.ts). Úsalas solo para la demo local. Las contraseñas se almacenan en texto plano.

`GET /api/health` confirma la conexión. `docker compose down` conserva el volumen. Al volver a iniciar, la carga respeta la obra existente y las credenciales modificadas.

> [!WARNING]
> `docker compose down -v` elimina los volúmenes del proyecto, incluida la base de la demo.

<details>
<summary><strong>Configurar la revisión diaria, el modelo de IA y WhatsApp</strong></summary>

Para habilitar «Analizar todas las obras» en Administración, configura `DAILY_ANALYSIS_ADMIN_ACTOR_IDS` con los identificadores de las cuentas autorizadas separados por comas (`ACT-ADMIN` en el caso cero) y `DAILY_ANALYSIS_ADMIN_ORIGIN` con el origen exacto de la aplicación, por ejemplo `http://localhost:4820`. El permiso global requiere ambas variables y un cargo de administración.

El chat y el análisis diario consultan `/api/reviews` en modo de solo lectura con `DAILY_ANALYSIS_SERVICE_TOKEN`. El servidor usa `http://127.0.0.1:4820` por defecto. Define `LEADWAY_REVIEWS_ORIGIN` en el entorno de la web si su puerto interno es distinto.

Para ejecutar la revisión automática a las **07:00 de Santiago**, configura el mismo `DAILY_ANALYSIS_SERVICE_TOKEN` en la web y el programador. Inicia el perfil que agrega Redis y el proceso de BullMQ.

```sh
docker compose --profile daily-analysis up --wait
```

La interpretación con IA requiere `ANTHROPIC_API_KEY`. Para usar WhatsApp, configura las variables `KAPSO_*` de [.env.example](.env.example) en el proceso web y conecta el webhook de Kapso. El Compose base no pasa esas variables al contenedor. Usa un número de prueba autorizado. El [guion del proveedor](packages/agent/src/orquestador/guion.ts) es una simulación para ensayos y no acredita un envío real.

</details>

<details>
<summary><strong>Desarrollar sin Docker y consultar el despliegue</strong></summary>

Usa Node.js 24 o superior y pnpm 12.6.0. Si ya tienes un archivo `.env`, conserva su contenido y omite la primera línea. Estos comandos usan un archivo SQLite independiente del volumen de Compose.

```sh
cp .env.example .env
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
```

En otra terminal, ejecuta las verificaciones desde la raíz.

```sh
pnpm typecheck && pnpm lint && pnpm build
```

**Producción** · https://leadway.donkelab.es corre siempre un tag `vX.Y.Z`. Un push a `main` solo corre CI. Para publicar, `git tag vX.Y.Z && git push origin vX.Y.Z`. Para volver atrás, `ssh coolify leadway-deploy pin <tag anterior>`. Detalle en [infra/coolify](infra/coolify/README.md).

</details>

## Probar el motor

Con las dependencias instaladas, ejecuta desde la raíz las pruebas con datos sintéticos. Estas pruebas no requieren WhatsApp ni credenciales del modelo.

```sh
pnpm --filter @reagenda/engine test
```

La [prueba de cobertura](packages/engine/src/cobertura.test.ts) compara cantidades y fechas de entrega. Si llegan 80 planchas a tiempo en vez de 70 y el resto llega después del lunes, el faltante baja de 50 a 40. La [prueba de aceptación](packages/engine/src/aceptacion-s4.test.ts) recorre la corrección del piso 4 al 6 y comprueba que la aprobación de Carla por sí sola mantiene el plan original.

## Referencias de la hackathon

Consulta las [bases resumidas por el equipo](docs/investigacion/01-bases-y-estrategia.md), el [plan de trabajo](docs/equipo-hackathon/FRAMEWORK.md) y la [revisión histórica para el jurado](docs/equipo-hackathon/JURADO.md).

<details>
<summary><strong>Contribuir al proyecto y consultar el roadmap</strong></summary>

Antes y después de cada cambio, consulta el [diccionario de reglas y arquitectura](docs/coding-and-architecture-rules.md) con la skill [check-coding-and-arch-rules](.agents/skills/check-coding-and-arch-rules/SKILL.md).

Para probar las skills del proyecto, sigue la [guía de evaluación](docs/evaluacion-skills.md).

1. Leer [las reglas comunes](AGENTS.md), las [decisiones D1–D8](docs/DEFINICION-FUNCIONAL.md) y las [asignaciones por bloque](docs/ASIGNACIONES-DE-TRABAJO.md).
2. Revisar el [contrato v1.1 propuesto](openspec/changes/coordinate-material-shortage/design.md) y elegir tareas según la funcionalidad.

| Cambio P0 | Responsable por funcionalidad |
|---|---|
| [Coordinación del faltante](openspec/changes/coordinate-material-shortage/tasks.md) | Nico S0, Oscar S3, Mike S4, Seba S5 |
| [Vigilancia de partidas](openspec/changes/archive/2026-12-20-monitor-partida-readiness/tasks.md) | Seba S1, Nico S2, Oscar S6 |
| [Avance diario](openspec/changes/record-daily-progress/tasks.md) | Nico S7 |

Los cambios describen lo que se va a construir. Solo el comportamiento verificado pasa a [especificaciones vigentes](openspec/specs/).

OpenSpec 2.4.1, esquema [spec-driven](openspec/config.yaml). Con la CLI disponible desde la raíz se puede revisar el plan.

```sh
openspec status --change coordinate-material-shortage
openspec validate --all --strict
```

Claude Code y Codex tienen integraciones de proyecto. [Documentación oficial](https://openspec.dev/).

### Roadmap

El [roadmap visual](docs/ROADMAP.html) obtiene el avance del P0 y su cierre estimado del [plan del MVP](docs/PLAN-MVP-CASO-CERO.md#avance-por-hito). Activa los hooks una vez por clon con `git config --local core.hooksPath .githooks`. Cada commit sincroniza el HTML con el plan del índice. El push a `main` y el CI comprueban la versión que se publica. Para actualizar el HTML local al editar el plan, ejecuta `node scripts/sync-roadmap.mjs`.

</details>

<details>
<summary><strong>Explorar los prototipos históricos y las fuentes</strong></summary>

## Prototipos históricos de diseño

Estos ejemplos son independientes de la aplicación funcional. La [página de entrada](prototypes/index.html) trae el guion del pitch y enlaza cada prototipo. Abre los HTML directamente en el navegador. Los prototipos usan datos sintéticos y funcionan sin instalación.

- [Arquitectura](prototypes/arquitectura.html) muestra el flujo propuesto de Leadway paso a paso, con su diagrama.
- [Caso cero](prototypes/reagenda-caso-cero.html) es el caso del pitch, el más simple: una entrega parcial y el cambio de cuadrilla en ocho pasos de chat.
- [Chat](prototypes/reagenda-chat.html) recorre una conversación simulada sobre una entrega parcial y el cambio de cuadrilla.
- [Puesta en marcha](prototypes/reagenda-inicio.html) simula cómo el agente pide los datos que necesita para empezar. Es una propuesta: no está en las especificaciones.
- [Documentos de obra](prototypes/reagenda-documentos.html) permite cargar y revisar archivos. Selecciona **Probar con ejemplos** para explorar el caso de puertas. Los datos se pierden al recargar la página.

Copiados de `hackathon-cchc` en `af99140`. Conserva las carpetas `documentos/` y `arquitecturas/` junto a los HTML para que se carguen los estilos y scripts.

## Índice de evidencia

La investigación vive en el repositorio separado **hackathon-cchc**, revisión `e7ba6823a08caf25b21dc272e8b0ef616ad91e5d`. Consultar bajo `docs/investigacion/` la entrevista 10, el encaje 12, ambas mentorías 14 y `propuestas/reagenda.md` (§4 y §13). Los ejemplos son sintéticos. El archivo documental no es una dependencia de ejecución.

</details>
