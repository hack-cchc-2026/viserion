# EstadoAgente

Bloque que muestra si el agente está activo o pausado, quién lo pausó y cuándo, con el control para cambiarlo.

**Base shadcn**: `Card` con `Badge` y `Button`.

**Estado**: propuesta de diseño v1.

**Estados**
- **Activo**: ícono `Activity` y "Agente activo"; botón secundario "Pausar agente".
- **Pausado**: etiqueta ámbar con ícono `Pause` y "Pausado", quién y cuándo; botón primario "Reanudar".
- **Sin permiso**: roles que no son `admin` ven el estado sin botón.

**Reglas**: el estado que se muestra es el confirmado por el servidor. Durante la pausa el agente no envía mensajes, no propone ni aplica cambios, y la interfaz lo dice.

**Fuente**: requisito "Pausa del administrador" (`openspec/changes/coordinate-material-shortage/specs/decision-center/spec.md`) y "Historial y controles administrativos" (`add-case-zero-backoffice`).
