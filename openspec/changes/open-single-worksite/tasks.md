# Tasks

Responsable sugerido: Miguel (app-web). Prioridad alta: acorta la entrada a la demo.

## 1. Entrada directa

- [x] 1.1 En `/obras`, listar las obras autorizadas y disponibles de la sesión; con una sola, redirigir a `/obras/[workId]`; con ninguna, mantener el estado vacío; con dos o más, mostrar el selector. Aceptación: al entrar con una cuenta de demostración se llega al panel sin ver "Selecciona una obra"; `pnpm typecheck` y `pnpm lint` en verde.
- [x] 1.2 En `/obras/[workId]`, ocultar "Volver a obras" cuando la sesión tiene una sola obra y evitar un ciclo de redirecciones si la obra no está disponible. Aceptación: el panel no muestra el botón; una obra sin datos muestra el estado vacío y no entra en un ciclo.
- [x] 1.3 Verificar la interfaz del panel en celular y escritorio, y actualizar `docs/DEFINICION-FUNCIONAL.md` y el diccionario de reglas. Aceptación: medición de `verificar-interfaz` revisada y `openspec validate --all --strict` en verde.

## Workflow follow-up

- Sincronizar y archivar tras revisión humana.
