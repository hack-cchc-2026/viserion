# Análisis preventivo diario

## Purpose

Activa de forma periódica el análisis preventivo de todas las obras registradas, informando el resultado de cada una y conservando los límites de autonomía y aprobación humana.

## Requirements

### Requirement: Programación diaria del análisis

El sistema SHALL iniciar una corrida global cada día a las 07:00 de `America/Santiago` y emitir un único `POST` autenticado por corrida para activar el análisis por lote.

#### Scenario: Tick diario
- **WHEN** llega la hora programada de una jornada
- **THEN** se encola una corrida global y el proceso de servicio envía un único `POST` por lote.

#### Scenario: Reinicio del scheduler
- **WHEN** el proceso scheduler se reinicia antes de la siguiente hora programada
- **THEN** conserva una sola programación diaria y continúa produciendo corridas en la hora configurada.

### Requirement: Activación autenticada de servicio

La API SHALL aceptar la activación del lote solo con credencial de servicio válida y SHALL derivar la identidad técnica de la configuración, nunca de un actor o rol suministrado en la petición.

#### Scenario: Credencial válida
- **WHEN** el scheduler envía la solicitud con la credencial de servicio configurada
- **THEN** la API inicia el procesamiento del lote sin requerir ni crear una sesión de usuario.

#### Scenario: Credencial inválida o ausente
- **WHEN** la solicitud no presenta una credencial válida
- **THEN** la API la rechaza antes de enumerar o procesar obras.

#### Scenario: Identidad enviada por el cliente
- **WHEN** el cuerpo incluye `actorId` o `role`
- **THEN** la API rechaza la petición como inválida antes de iniciar el procesamiento.

### Requirement: Resultado por cada obra registrada

La API SHALL enumerar todos los registros `Work` y SHALL devolver un resultado identificable por `workId` para cada obra, sin filtrar por una zona horaria o estado activo inexistente.

#### Scenario: Lote con varias obras
- **WHEN** la API recibe una activación válida y existen uno o más registros `Work`
- **THEN** solicita el análisis preventivo de cada registro y devuelve un resultado correspondiente a cada `workId`.

#### Scenario: Falla aislada
- **WHEN** falla el análisis de una obra del lote
- **THEN** la API informa esa falla para su `workId` y continúa con las demás obras.

#### Scenario: Rama P-TAB no aplicable
- **WHEN** una obra no contiene el requerimiento al que se limita la revisión de despacho P-TAB
- **THEN** esa rama se informa como no aplicable y no impide ejecutar las revisiones generales ni procesar las demás obras.

### Requirement: Límites de autonomía y pausa

El análisis diario SHALL respetar la pausa de cada obra y las compuertas humanas vigentes; no SHALL confirmar propuestas ni cambiar el plan sin las aprobaciones y conformidades requeridas.

#### Scenario: Obra pausada
- **WHEN** una obra está pausada al comenzar su procesamiento
- **THEN** el resultado identifica la pausa y el agente no envía, propone ni aplica acciones para esa obra.

#### Scenario: Propuesta pendiente de aprobación
- **WHEN** el análisis produce una propuesta que requiere decisión humana
- **THEN** la propuesta permanece pendiente y el plan conserva su versión hasta satisfacer las aprobaciones y conformidades requeridas.

### Requirement: Reintento sin duplicación

El procesamiento SHALL conservar la deduplicación existente de consultas y avisos para la misma obra, línea y revisión cuando una corrida se repite.

#### Scenario: Corrida repetida
- **WHEN** se procesa nuevamente la misma revisión de una obra
- **THEN** no se duplica una consulta ni un aviso preventivo ya persistido para esa revisión.
