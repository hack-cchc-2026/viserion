# Viserion · Reagenda

Monorepo de desarrollo de Reagenda para la Hack CChC 2026 (18–20 de diciembre, Santiago). El equipo Viserion declaró **Agentes para la cadena de valor** en el README inicial. La investigación recomienda el Track 2. Vichi debe confirmar la inscripción antes del pitch.

**Estado inicial** · Sin producto implementado en este repositorio. El MVP propuesto busca anticipar una entrega parcial y acordar con terreno otra actividad para la cuadrilla.

## Para empezar

1. Leer [las reglas comunes](AGENTS.md) y la [propuesta](openspec/changes/coordinate-material-shortage/proposal.md).
2. Acordar el [contrato v1](openspec/changes/coordinate-material-shortage/design.md) y elegir una [tarea](openspec/changes/coordinate-material-shortage/tasks.md).
3. Consultar [comportamiento vigente](openspec/specs/) y solo los [escenarios propuestos](openspec/changes/coordinate-material-shortage/specs/) relevantes.

OpenSpec 2.4.1, esquema [spec-driven](openspec/config.yaml). Con la CLI disponible desde la raíz se puede revisar el plan.

```sh
openspec status --change coordinate-material-shortage
openspec validate --all --strict
```

Claude Code y Codex tienen integraciones de proyecto. [Documentación oficial](https://openspec.dev/). Crear apps/ con la primera aplicación y packages/ al compartir código. Servicios e infraestructura solo cuando exista una necesidad concreta. Stack pendiente.

## Índice de evidencia

La investigación vive en el repositorio separado **hackathon-cchc**, revisión `e7ba6823a08caf25b21dc272e8b0ef616ad91e5d`. Consultar bajo `docs/investigacion/` la entrevista 10, el encaje 12, ambas mentorías 14 y `propuestas/reagenda.md` (§4 y §13). El guion de referencia está en `reagenda-chat.html`. Los ejemplos son sintéticos. El archivo documental no es una dependencia de ejecución.
