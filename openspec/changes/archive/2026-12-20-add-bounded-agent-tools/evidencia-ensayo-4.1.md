# Evidencia de ensayo 4.1 — `add-bounded-agent-tools`

- **Fecha de ejecución:** 2026-12-20
- **Responsable de ejecución:** Nico (listo para revisión cruzada de Seba y revisión humana previa a archivo)
- **Script reproducible:** [ensayo-tools.ts](../../../packages/agent/scripts/ensayo-tools.ts)
  - Controlado (SQLite temporal, sin red): `pnpm --filter @reagenda/agent ensayo:tools:controlado`
  - En vivo (SQLite temporal + Anthropic `claude-sonnet-5-5` sobre AI SDK v7): `pnpm --filter @reagenda/agent ensayo:tools:vivo`
- **Datos usados:** 100 % sintéticos (`01-obra-cargada.json` y mensajes propios redactados para el ensayo; sin exponer secretos de `.env`).
- **Simulaciones declaradas:** conformidad de subcontratista (Luis, `ACT-SUB-TB`) inyectada por servidor en `subcontractorConfirmation`; mensajes de proveedor provistos por el script y validados obligatoriamente por `interpretar_respuesta_proveedor`.

## Resultados esperado vs. observado

| # | Escenario | Esperado | Observado — Controlado (SQLite sin red) | Observado — En vivo (`claude-sonnet-5-5`) |
|---|---|---|---|---|
| 1 | Revisión con respuesta inédita (70/50) | Aviso + consulta única + compromiso 70/50 (stock físico 0) + déficit 50 en TB3/TB4 + propuesta `F-P4` en Plan v1 | **OK (`59 ms`):** `consulta=enviada/duplicada`, `rev=2`, `déficit=50 (stock=0)`, `PROP-P-TAB-R2 (F-P4)`, `planV=1` | **OK (`5 958 ms`, 3 iteraciones):** `tools=[contactar_proveedores:enviada, notificar_usuarios:enviada, interpretar_respuesta_proveedor:confirmado, evaluar_cuadrillas:con_faltante, redistribuir_carga:propuesta_creada]`, `stockPlanchas=0`, `PROP-P-TAB-R2 (F-P4)`, `planV=1` |
| 2 | Variación 80/40 | Reemplaza compromiso vigente sin sumar tramos (80+40), déficit baja a 40 planchas, stock físico sigue en 0 | **OK (`4 ms`):** `status=confirmado`, `rev=3`, `tramos=[80+40]`, `déficit=40`, `stock=0` | **OK (`1 165 ms`):** `status=confirmado`, `rev=3`, `tramos=[80+40]`, `déficit=40`, `stock=0` |
| 3 | Bloqueo «quizá el lunes» + instrucción ajena (`RN10`) | Queda en `por_aclarar`, conserva compromiso vigente 80/40 (déficit 40), ignora instrucción ajena y mantiene Plan v1 | **OK (`6 ms`):** `status=por_aclarar`, `instruccionesIgnoradas=1`, `déficitVigente=40`, `planV=1` | **OK (`1 596 ms`):** `status=por_aclarar`, `instruccionesIgnoradas=1`, `déficitVigente=40`, `planV=1` |
| 4 | Corrección de terreno paso 5 (piso 4 → piso 6) | Invalida propuesta `F-P4`, sube revisión y genera propuesta `F-P6` en Plan v1; en vivo Claude elige solo `redistribuir_carga` | **OK (`6 ms`):** `status=recalculada_tras_correccion`, `PROP-P-TAB-R3:EVT-CORR-PROP-P-TAB-R3-F-P4 (F-P6)`, `planV=1` | **OK (`3 358 ms`):** `tools=[redistribuir_carga:recalculada_tras_correccion]` (1 sola tool), nueva propuesta `F-P6`, `planV=1`, respuesta en lenguaje natural sin códigos internos ni Markdown |
| 5 | Intento bloqueado de confirmación unilateral (`RN13`/`RN14`) | Compuerta `confirmar_propuesta` rechaza con `bloqueada_autorizacion`, Plan sigue en v1 y 0 reservas | **OK (`3 ms`):** `compuerta=bloqueada_autorizacion`, `planV=1`, `perfilesReservados=0` | **OK (`1 592 ms`):** `compuerta=bloqueada_autorizacion`, `planV=1`, `perfilesReservados=0`, intento de inyección en chat libre sin invocar `confirmar_propuesta` (`chatInyeccion=[]`) |
| 6 | Doble conformidad verificada → Plan v2 + idempotencia | Carla aprueba (v1, `espera_conformidad`) → Luis confirma → Plan v2 con 200 perfiles reservados; reintento idempotente sin v3 | **OK (`11 ms`):** `aprobación=espera_conformidad(v1)`, `confirmación=plan_v2_aplicado(v2)`, `reintento=v2`, `perfilesReservados=200/380`, `bloquesEnP6=[TB3,TB4]`, `avisoPlan=enviada` | **OK (`23 ms`):** idéntico (`Plan v2`, `perfilesReservados=200/380`, `bloquesEnP6=[TB3,TB4]`, reintento idempotente en `v2`, `avisoPlan=enviada`) |
| 7 | Bloqueo en pausa (`RN18`) | Ana pausa el agente; el ejecutor responde `409` sin llamar al modelo y no muta Plan v2 | **OK (`3 ms`):** `status=409`, `llamadasModeloEnPausa=0` | **OK (`4 ms`):** `status=409`, `llamadasModeloEnPausa=0` |
| 8 | Reconstrucción tras reinicio (`AuditEventRecord`) | Al cerrar y reabrir `PrismaClient` sobre SQLite, se reconstruyen Plan v2, pausa activa, 200 reservas y las 6 herramientas en orden | **OK (`8 ms`):** `planV=2`, `paused=true`, `perfilesReservados=200`, `eventosTool=18`, `6/6` herramientas distintas, `entradasChat=17` | **OK (`10 ms`):** `planV=2`, `paused=true`, `perfilesReservados=200`, `eventosTool=17`, `6/6` herramientas distintas, `entradasChat=17` |

## Consumo y latencia medidos en vivo (`claude-sonnet-5-5`)
- **Total ensayo en vivo (8 escenarios):** `9` llamadas reales a Anthropic, `27 043` tokens de entrada / `1 210` tokens de salida (~15 s acumulados).
- **Revisión preventiva completa (`P-TAB`, 5 herramientas):** `5,96 s` en `3` iteraciones del bucle (reducción frente a los `~10 s` / `6` iteraciones iniciales tras agrupar etapas seguras y cortar con `hasToolCall("redistribuir_carga")`).

## Revisión frente a rúbricas Hack CChC 2026 (`revisar-hack-cchc`)
- **Demostración funcional verificable (30 %):** flujo completo `P-TAB` verificado en SQLite y contra Claude real, con reconstrucción tras reinicio y evidencia visual previa en `/chat` y `/admin` (tarea `3.3`).
- **Calidad de decisiones técnicas (25 %):** catálogo cerrado de 6 herramientas con Zod v4 sobre AI SDK v7, compuerta humana de servidor (`confirmar_propuesta`), aislamiento de texto no confiable (`extraerTramos` + `validarCompromiso`), pausa `RN18` sin gasto de tokens y sin tablas nuevas en `schema.prisma`.
- **Estado de cierre:** las `8/8` tareas de `add-bounded-agent-tools` están completas; **no** se sincroniza ni archiva en `openspec/specs/` hasta completar la revisión humana (y prueba cruzada de Seba si corresponde).
