# Spec Delta

## ADDED Requirements

### Requirement: Activación del lote bajo demanda

La aplicación SHALL permitir a una cuenta de administración con permiso explícito para operar sobre todas las obras iniciar el análisis preventivo global desde el panel. El lote SHALL conservar las reglas de pausa, resultados parciales, deduplicación y aprobación humana de la corrida diaria.

#### Scenario: Ejecutar desde administración

- **WHEN** una persona autorizada pulsa «Analizar todas las obras» en Administración
- **THEN** la aplicación inicia el lote de inmediato, sin esperar al siguiente tick ni cambiar su hora, e informa cuántas obras se completaron, se pausaron o fallaron.

#### Scenario: Solicitud repetida mientras se muestra la ejecución

- **WHEN** el panel espera el resultado del lote
- **THEN** informa que el análisis está en curso e impide un segundo envío desde ese control.

#### Scenario: Cuenta sin permiso global

- **WHEN** una cuenta sin permiso global abre el panel o llama a la ruta protegida de activación
- **THEN** el botón permanece oculto y el servidor deniega cualquier solicitud sin iniciar el lote ni devolver datos de otras obras.

#### Scenario: Sesión vencida o solicitud de otro origen

- **WHEN** el servidor recibe una activación sin sesión válida o desde un origen no autorizado
- **THEN** rechaza la solicitud antes de iniciar el lote.

#### Scenario: No se puede completar la solicitud del lote

- **WHEN** el panel no recibe un resultado válido del lote
- **THEN** informa que no pudo confirmar el resultado, habilita un nuevo intento y evita afirmar que el análisis terminó.
