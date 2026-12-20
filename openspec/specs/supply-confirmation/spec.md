# Supply confirmation

## Purpose

Coordinar las consultas internas de compra y entrega con el responsable correcto.

## Requirements

### Requirement: Avisos preventivos por responsable

El agente SHALL dirigir cada restricción a su responsable por chat interno una sola vez por tipo, obra, partida, material y revisión, respetando la pausa.

#### Scenario: Aviso a terreno por despacho sin confirmar

- **WHEN** el lunes 14 de diciembre de 2026 a las 08:00 se revisa P-TAB con el agente activo, stock libre de planchas 0 y la OC-1043 aprobada por 120 planchas sin tramos confirmados
- **THEN** el jefe de terreno recibe un aviso con P-TAB, OC-1043, las 120 planchas sin despacho confirmado y los bloques A1, A2, B1 y B2 afectados. La OC aprobada no abre una restricción por OC faltante.

#### Scenario: Revisión repetida del despacho de P-TAB

- **WHEN** se vuelve a revisar la misma revisión de P-TAB con la restricción de despacho sin confirmar y el aviso ya registrado
- **THEN** el jefe de terreno conserva un solo aviso de ese tipo para la misma obra, partida, material y revisión.

#### Scenario: Revisión de P-TAB durante la pausa

- **WHEN** se revisa P-TAB con la restricción de despacho sin confirmar y el agente en pausa
- **THEN** el agente no envía el aviso a terreno.

#### Scenario: Revisión repetida de cerámica

- **WHEN** se revisa dos veces P-CER sin OC en la misma revisión
- **THEN** Paula recibe un único aviso con partida, material, cantidad y fecha límite.

#### Scenario: Responsable desconocido

- **WHEN** no se identifica al responsable de la restricción
- **THEN** se solicita aclaración interna sin adivinar destinatario.

### Requirement: Aviso del subcontratista a bodega

El agente SHALL pedir al responsable del subcontratista el aviso pendiente, conservar el original y comunicar a bodega solo datos completos y validados sin aumentar existencias.

#### Scenario: Aviso válido de pintura

- **WHEN** tras la consulta a Diego por P-PIN llega dos veces el mismo mensaje con material, cantidad, unidad, fecha y hora inequívocos
- **THEN** se guarda un aviso, Marta recibe los datos una sola vez, se cierra la restricción de aviso y el stock no cambia.

#### Scenario: Aviso incompleto

- **WHEN** Diego confirma el día sin indicar hora
- **THEN** se pide la hora, la restricción sigue abierta y no se anuncia una entrega confirmada a Marta.

### Requirement: Acceso de responsables al chat interno

El sistema SHALL habilitar cuentas de demostración por actor para administración, terreno, compras, bodega y subcontratistas. SHALL mantener correos únicos aunque varios actores compartan un rol. El proveedor MUST NOT recibir acceso web. La autenticación no concede permisos de administración ni aprobación de propuestas.

#### Scenario: Responsable de compras, bodega o subcontratista inicia sesión

- **WHEN** Paula, Marta, Luis o Diego inicia sesión con las credenciales sintéticas de su actor
- **THEN** abre el chat de su obra, ve los avisos dirigidos a su actor y sus mensajes quedan atribuidos a su sesión.

#### Scenario: Proveedor sin sesión web

- **WHEN** Rosa intenta iniciar sesión con credenciales sintéticas de proveedor
- **THEN** se rechaza el acceso y no se crea una sesión.
