# Spec Delta

## MODIFIED Requirements

### Requirement: Estado y evidencia por partida
El sistema SHALL mostrar avance, estado, motivo y evidencia de las partidas en la ventana de anticipación al revisar o recibir datos nuevos. SHALL mostrar cada material requerido con su descripción técnica, su estado preventivo y las cantidades/evidencias disponibles, relacionando la compra con su proveedor cuando exista.

#### Scenario: Cobertura física y proyectada
- **WHEN** una partida cuenta con material físico libre suficiente y otra depende de promesas a tiempo
- **THEN** la primera aparece cubierta en verde y la segunda en riesgo en amarillo.

#### Scenario: Faltante o incertidumbre
- **WHEN** una partida tiene déficit comprobado en un bloque y otra tiene saldos contradictorios
- **THEN** la primera aparece roja con el bloque afectado y la segunda por verificar sin certificar disponibilidad.

#### Scenario: Varios materiales asociados a una partida
- **WHEN** una partida requiere cerámicos, fragüe y pintura, y la pintura tiene una entrega pendiente mientras el fragüe está sin stock
- **THEN** el dashboard muestra cada material con su descripción, unidad y estado preventivo correspondiente, conserva el estado global de la partida y señala el faltante del fragüe y la cobertura proyectada de la pintura sin sumar o mezclar sus cantidades.

#### Scenario: Material de compra propia con proveedor
- **WHEN** un requerimiento tiene una línea de OC propia con proveedor relacionado y el material presenta faltante o entrega comprometida
- **THEN** quien revisa la partida puede identificar el material, el proveedor, el estado de compra, el stock o déficit y la evidencia de entrega asociada.

#### Scenario: Material suministrado por subcontratista
- **WHEN** el requerimiento es suministrado por un subcontratista y vence el plazo sin aviso de recepción a bodega
- **THEN** el material aparece con el detalle del faltante de aviso y el responsable de suministro, sin inventar una OC ni un proveedor de compra.

#### Scenario: Descripción o saldo desconocido
- **WHEN** un material requerido no tiene una descripción técnica informada o su saldo de inventario es desconocido
- **THEN** el sistema identifica el dato pendiente para ese material, conserva `null` como desconocido y no lo presenta como cero ni como material cubierto.
