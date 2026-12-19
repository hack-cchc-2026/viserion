# Bandeja de notificaciones · web móvil · v1

Bandeja de Carla (jefe de terreno). Está en el mismo canvas que el chat, "Leadway · Chat v1" en Claude, para que las pestañas Bandeja y Chat con Leadway naveguen entre ambas pantallas en el prototipo.

## Pantallas

- **Todas (interactiva)**: tocar una notificación abre su detalle; "Notificaciones" vuelve a la lista. Las de P-TAB llevan al chat en el paso de la cuenta y la propuesta.
- **Pendientes**: solo las que piden una acción de Carla.
- **Detalle**: estado, título, quién y cuándo, resumen, evidencia, nota y la acción que corresponda.
- **Vacía**: sin pendientes; "Ver todas" muestra las de seguimiento.
- **Agente pausado**: aviso arriba, notificación de la pausa y la propuesta bloqueada.
- **Modo oscuro**: todas, detalle y vacía, con la propuesta v2.

## Tipos de notificación

| Notificación | Estado | ¿Pendiente para Carla? | Acción en el detalle |
|---|---|---|---|
| Faltan 50 planchas para P-TAB (B1 y B2, viernes 18, 08:00) | Faltante | Sí | Ver la cuenta en el chat |
| Propuesta por aprobar: mover B1 y B2 al piso 6 | Vigente (o Bloqueada por la pausa) | Sí | Revisar y aprobar en el chat |
| Falta el parte diario de P-MOL | Desconocido, nunca cero | Sí | Registrar parte |
| P-CER no tiene orden de compra | En riesgo | No: seguimiento, avisada Paula | Ninguna |
| P-PIN sin aviso a bodega | En riesgo | No: seguimiento, Leadway le pidió el aviso a Diego | Ninguna |
| Ana pausó el agente | Pausado | No | Ninguna; solo administración reanuda |

## Reglas para implementar

- Una notificación pendiente lleva fondo levemente teñido de `acento`, título en negrita y un punto de `acento` con texto para lectores de pantalla.
- El estado siempre con etiqueta e ícono, nunca solo color.
- El detalle muestra la evidencia que entrega el servidor; la interfaz no calcula.
- Con el agente pausado, la propuesta no se puede aprobar.
- Un solo recordatorio de parte diario por obra y jornada.

## Componentes

Pestanas (Tabs), filtros (ToggleGroup), fila (Item + [EstadoPartida](../ds/componentes/EstadoPartida.md) como Badge), detalle (Card con lista `dl`), acción ([Boton](../ds/componentes/Boton.md)), vacía ([EstadoVacio](../ds/componentes/EstadoVacio.md), Empty), pausa ([Aviso](../ds/componentes/Aviso.md), Alert).

## Datos

Las partidas, cantidades, responsables, la revisión de las 08:00 y el límite del parte a las 18:00 salen del caso cero (`docs/DEFINICION-FUNCIONAL.md` y `packages/db/src/contracts/mocks/caso-cero-ptab/`). Las horas 09:13 y domingo 18:30 son de ejemplo.
