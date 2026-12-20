# Proposal

## Why

El caso cero describe un aviso preventivo como si el agente ya tuviera un disparador diario, pero hoy la revisión depende de una acción manual y no existe un proceso BullMQ que inicie el flujo. Una programación diaria demostrable a las 07:00 de `America/Santiago` permite iniciar el análisis preventivo sin atribuirlo a una persona ni retirar la revisión manual independiente.

## What Changes

- Agregar una capacidad para programar una corrida diaria global mediante BullMQ y activar el análisis preventivo por un único `POST` autenticado por lote.
- Definir que la API enumera todos los registros `Work`, procesa cada obra de manera independiente e informa resultados distinguibles por `workId`, incluso ante pausa o fallos parciales.
- Mantener la revisión manual como disparador independiente y conservar la pausa, deduplicación y compuertas humanas existentes.
- Aclarar que el tick usa `America/Santiago`, sin programaciones por zona horaria de obra ni un nuevo registro persistente de ejecución diaria.

## Capabilities

### New Capabilities

- `daily-preventive-analysis`: programación diaria y contrato de activación autenticada del análisis por lote para todas las obras.

### Modified Capabilities

Ninguna.

## Impact

- Nuevo proceso `packages/scheduler` con BullMQ y Redis, más configuración local y de producción.
- Nueva ruta interna de servicio en `packages/app-web`, contratos Zod y tipos compartidos para la petición y respuesta por obra.
- Orquestación en `packages/agent` que reutiliza el análisis existente y no omite las compuertas humanas.
- Alineación de `docs/PLAN-MVP-CASO-CERO.md`, `docs/DEFINICION-FUNCIONAL.md`, `docs/coding-and-architecture-rules.md` y el diagrama de arquitectura.
- La propuesta depende de verificar la implementación del análisis upstream; no sincroniza especificaciones vigentes ni declara completos los cambios upstream.