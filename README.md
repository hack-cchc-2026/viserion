<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/marca/leadway-banner-dark-v1.svg">
  <img src="design/marca/leadway-banner-light-v1.svg" alt="Leadway · Agentes para la obra · Hack CChC 2026" width="100%">
</picture>

# Viserion · Leadway

Leadway es un agente inteligente que monitorea proactivamente las partidas de una obra, verificando que los materiales, recursos, documentos y condiciones necesarias estén disponibles en tiempo y forma, gestionando desviaciones y coordinando acciones preventivas con los responsables.

Monorepo de desarrollo de Leadway para la Hack CChC 2026 (18–20 de diciembre, Santiago). El equipo Viserion eligió el **Track 2 · Agentes para la obra** el 19 de diciembre de 2026. El README inicial declaraba cadena de valor. La [definición funcional](docs/DEFINICION-FUNCIONAL.md) reúne producto, decisiones, slices y demo.

**Estado local** · La demo incluye acceso por rol y carga de la obra sintética. El MVP propuesto busca anticipar una entrega parcial y acordar con terreno otra actividad para la cuadrilla.

## Para empezar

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

Claude Code y Codex tienen integraciones de proyecto. [Documentación oficial](https://openspec.dev/). Servicios e infraestructura solo cuando exista una necesidad concreta. D5 y D6 fijan chat propio, bandejas internas y SQLite con Prisma.

### Roadmap

El [roadmap visual](docs/ROADMAP.html) obtiene el avance del P0 y su cierre estimado del [plan del MVP](docs/PLAN-MVP-CASO-CERO.md#avance-por-hito). Activa los hooks una vez por clon con `git config --local core.hooksPath .githooks`. Cada commit sincroniza el HTML con el plan del índice. El push a `main` y el CI comprueban la versión que se publica. Para actualizar el HTML local al editar el plan, ejecuta `node scripts/sync-roadmap.mjs`.

## Monorepo

Workspace de pnpm 12 con Node 24. Sin Turborepo: los paquetes se consumen como código TypeScript desde Next y no hay builds intermedios que cachear.

| Carpeta | Contenido |
|---|---|
| [packages/app-web](packages/app-web) | Next.js 16 (App Router), Tailwind 4, shadcn/ui (Radix), TanStack Query, Zustand y Zod. Bandeja, chat y orquestador en route handlers. |
| [packages/db](packages/db) | Prisma 7 sobre SQLite (`@reagenda/db`). Esquema vacío: lo define S0. |

`packages/engine` (motor) y `packages/agent` (intérprete) se crean cuando arranquen esos slices.

### Demo con Docker Compose

Ejecuta `docker compose up --wait` y abre [Leadway](http://localhost:4820). Cada `docker compose up` construye la imagen web con el código actual de `packages/app-web` y reutiliza las capas de Docker que siguen válidas. Para incorporar cambios locales vuelve a ejecutar `up`. `docker compose restart` vuelve a iniciar el contenedor con su imagen actual.

Al arrancar, el contenedor ejecuta `prisma db push` con el esquema actual y, con `LEADWAY_SEED_DEMO=1`, carga las cuatro partidas del caso cero y las cuentas por actor antes de iniciar Next. SQLite usa `/data/reagenda.db` en el volumen `leadway-data`. Para cambiar el puerto local define `LEADWAY_PORT`.

En la portada, elige "Iniciar sesión". Ana, Carla, Paula, Marta, Luis y Diego pueden entrar al chat de su obra; Rosa sigue simulada por el equipo. Las credenciales sintéticas están en [las cuentas de S0](packages/db/src/s0/demo-accounts.ts). Úsalas solo para la demo local. Las contraseñas se almacenan en texto plano.

`GET /api/health` confirma la conexión. `docker compose down` conserva el volumen. Al volver a iniciar, la carga respeta la obra existente y las credenciales modificadas. **`docker compose down -v` elimina la base del proyecto.**

Para habilitar «Analizar todas las obras» en Administración, configura `DAILY_ANALYSIS_ADMIN_ACTOR_IDS` con los identificadores de las cuentas autorizadas separados por comas (`ACT-ADMIN` en el caso cero) y `DAILY_ANALYSIS_ADMIN_ORIGIN` con el origen exacto de la aplicación, por ejemplo `http://localhost:4820`. El permiso global requiere ambas variables y un cargo de administración.

El chat y el análisis diario consultan `/api/reviews` en modo de solo lectura con `DAILY_ANALYSIS_SERVICE_TOKEN`. El servidor usa `http://127.0.0.1:4820` por defecto. Define `LEADWAY_REVIEWS_ORIGIN` en el entorno de la web si su puerto interno es distinto.

### Desarrollo sin Docker

Estos comandos usan un archivo SQLite independiente del volumen de Compose.

```sh
cp .env.example .env
pnpm install
pnpm db:push
pnpm db:seed
pnpm dev
pnpm typecheck && pnpm lint && pnpm build
```

**Producción** · https://leadway.donkelab.es corre siempre un tag `vX.Y.Z`. Un push a `main` solo corre CI. Para publicar, `git tag vX.Y.Z && git push origin vX.Y.Z`. Para volver atrás, `ssh coolify leadway-deploy pin <tag anterior>`. Detalle en [infra/coolify](infra/coolify/README.md).

## Preparación para el jurado

Esta rama es una copia de trabajo. Confirmar el repositorio asignado por la organización antes del traslado y seguir allí el desarrollo evaluable. Consultar [bases v4](docs/investigacion/01-bases-y-estrategia.md), [plan de trabajo](docs/equipo-hackathon/FRAMEWORK.md) y [revisión del jurado](docs/equipo-hackathon/JURADO.md). La skill compartida [revisar-hack-cchc](.agents/skills/revisar-hack-cchc/SKILL.md) se puede invocar en Codex con `$revisar-hack-cchc`. Al trasladarla, incluir sus referencias documentales, AGENTS.md y los enlaces de los asistentes utilizados.

## Prototipos de Leadway

Empieza por la [página de entrada](prototypes/index.html): trae el guion del pitch y enlaza cada prototipo. Abre los HTML directamente en el navegador. Los prototipos usan datos sintéticos y funcionan sin instalación.

- [Arquitectura](prototypes/arquitectura.html) muestra el flujo propuesto de Leadway paso a paso, con su diagrama.
- [Caso cero](prototypes/reagenda-caso-cero.html) es el caso del pitch, el más simple: una entrega parcial y el cambio de cuadrilla en ocho pasos de chat.
- [Chat](prototypes/reagenda-chat.html) recorre una conversación simulada sobre una entrega parcial y el cambio de cuadrilla.
- [Puesta en marcha](prototypes/reagenda-inicio.html) simula cómo el agente pide los datos que necesita para empezar. Es una propuesta: no está en las especificaciones.
- [Documentos de obra](prototypes/reagenda-documentos.html) permite cargar y revisar archivos. Selecciona **Probar con ejemplos** para explorar el caso de puertas. Los datos se pierden al recargar la página.

Copiados de `hackathon-cchc` en `af99140`. Conserva las carpetas `documentos/` y `arquitecturas/` junto a los HTML para que se carguen los estilos y scripts.

## Índice de evidencia

La investigación vive en el repositorio separado **hackathon-cchc**, revisión `e7ba6823a08caf25b21dc272e8b0ef616ad91e5d`. Consultar bajo `docs/investigacion/` la entrevista 10, el encaje 12, ambas mentorías 14 y `propuestas/reagenda.md` (§4 y §13). Los ejemplos son sintéticos. El archivo documental no es una dependencia de ejecución.
