# 04 · Tres propuestas para conversar con el equipo

> Reagenda, Garantía Viva y Antes de Tapar son **nombres propuestos por el equipo**, no productos existentes.

## 1. Reagenda — Un retraso no tiene por qué detener una obra

**Track 2 y 3 · Favorita provisional**

> **Actualización (15 de diciembre):** esta es la versión original. Al validarla cambió el enfoque: el agente pregunta antes en vez de esperar el aviso, y propone mover la cuadrilla antes que cambiar de proveedor. Ver [07 · Validación](07-validacion-reagenda.md) y la idea completa en [propuestas/reagenda.md](propuestas/reagenda.md).

### El problema

Un proveedor avisa que las 120 planchas que debían llegar mañana se retrasarán tres días. Hay una cuadrilla programada para instalarlas. El encargado debe averiguar qué trabajo se verá afectado, contactar a proveedores alternativos y coordinar una solución.

### Qué haría el agente

Recibe el aviso, lo vincula con la orden de compra y la planificación, identifica la actividad afectada y solicita alternativas a proveedores autorizados. Cuando llegan respuestas, compara disponibilidad, costo y especificaciones. Prepara una recomendación para el encargado de compras, sin realizar compras ni cambiar la planificación oficial por su cuenta.

### Demo en tres minutos

1. Llega un correo de retraso en una bandeja de prueba.
2. El agente identifica la actividad y los 12 trabajadores afectados; consulta dos proveedores alternativos.
3. Uno responde que puede entregar mañana por $180.000 adicionales. Otro propone una fecha tardía. El agente prepara una opción y explica por qué.
4. El usuario aprueba o rechaza la propuesta y se registra la decisión.

**Ejemplo económico ficticio:** si un día de inactividad costara $720.000 y evitarlo implicara un sobrecosto de $180.000, la diferencia sería $540.000. Solo es válida si realmente se evita ese día y no hay otros costos; no es ahorro observado.

### MVP mínimo

- Una planilla con actividades, fechas y materiales requeridos.
- Una planilla de órdenes de compra y proveedores autorizados.
- Una bandeja de mensajes y respuestas de prueba.
- Un tablero de incidencias, alternativas y decisiones.

No necesitamos GPS, ERP, cotizaciones en vivo ni un optimizador de cronogramas. Un catálogo y dos alternativas controladas bastan. La dificultad principal será relacionar el aviso con la orden y actividad correctas, sin adivinar equivalencias de materiales.

### ¿Qué lo hace competitivo?

project44 y Aespada validan la importancia de gestionar excepciones y entregas. En Chile, BorK ya sigue órdenes y contacta proveedores. Nuestra hipótesis de diferenciación es conectar la incidencia con su consecuencia en obra y gestionar la recuperación. **Si la empresa ya resuelve ese flujo, debemos pivotar.**

### Las cinco preguntas

| Pregunta | Respuesta |
|---|---|
| Dueño | Encargado de abastecimiento, en coordinación con jefe de obra. |
| Cuándo actúa | Al recibir un aviso de retraso o respuesta de proveedor. |
| Hasta dónde llega | Identifica impacto, solicita disponibilidad y recomienda opciones. |
| Cómo se corrige | Vinculación manual de orden/actividad y aprobación o rechazo de alternativas. |
| Qué necesita | Planificación, órdenes, catálogo, contactos autorizados, costos y reglas. |

---

## 2. Garantía Viva — Tu contrato cambia. Tus garantías también.

**Track 3 · Alternativa más acotada**


> **Actualización (15 de diciembre):** esta es la versión original. La versión validada y ajustada está en [08 · Validación](08-validacion-garantia-viva.md) y la idea completa en [propuestas/garantia-viva.md](propuestas/garantia-viva.md).
### El problema

Se amplía el plazo de una obra. La garantía de fiel cumplimiento puede quedar corta respecto de las nuevas exigencias del contrato. Finanzas debe enterarse, revisar el documento, gestionar una modificación y confirmar que se recibió el respaldo correcto.

### Qué haría el agente

Lee la modificación, identifica las garantías vinculadas, contrasta sus datos con las condiciones aplicables y prepara una solicitud de renovación o modificación. Hace seguimiento y revisa si la respuesta coincide con lo solicitado. Si existe ambigüedad, deriva el caso a Finanzas o al administrador contractual.

### Demo en tres minutos

1. Se carga una modificación que mueve el término del contrato del 30 de junio al 30 de septiembre de 2027.
2. El agente detecta una garantía cuya vigencia resulta insuficiente según una cláusula de ejemplo. Cita la cláusula y calcula la fecha requerida mediante reglas.
3. Prepara una solicitud, la envía al responsable de prueba y recibe una respuesta incompleta.
4. Pide una corrección y deja el expediente listo para revisión humana.

**Ejemplo ficticio:** garantía por $42,5 millones. Es el monto de la garantía observada, no un ahorro ni una pérdida evitada.

### MVP mínimo

- Contrato original y modificación en PDF legible.
- Registro de garantías con monto, fecha y emisor.
- Regla contractual explícita, comprobada previamente por un experto.
- Solicitudes de prueba, historial y bandeja de aprobación.

Sin bancos, firmas electrónicas, emisión de pólizas ni conexión a aseguradoras. No se necesita calcular un riesgo crediticio. El agente no modifica ninguna garantía real.

### ¿Qué lo hace competitivo?

El artículo 96 del Decreto 75 del MOP establece, entre otras condiciones, la extensión de garantías cuando determinados aumentos de obra implican un mayor plazo contractual. Hay plataformas de gestión de garantías en Chile y referentes internacionales como Komgo. La oportunidad es reaccionar a modificaciones contractuales, no solo a vencimientos. Falta comprobar si el problema ocurre con suficiente frecuencia y si ya se resuelve automáticamente.

### Las cinco preguntas

| Pregunta | Respuesta |
|---|---|
| Dueño | Finanzas o administración de contratos. |
| Cuándo actúa | Al recibir una modificación contractual o nueva garantía. |
| Hasta dónde llega | Contrasta condiciones, solicita corrección y prepara expediente. |
| Cómo se corrige | El responsable ajusta reglas y referencias; aprueba la gestión. |
| Qué necesita | Contratos, modificaciones, garantías, responsables y reglas verificadas. |

---

## 3. Antes de Tapar — Evita construir dos veces

**Track 2 · Alternativa más visual**


> **Actualización (15 de diciembre):** esta es la versión original. La versión validada y ajustada está en [09 · Validación](09-validacion-antes-de-tapar.md) y la idea completa en [propuestas/antes-de-tapar.md](propuestas/antes-de-tapar.md).
### El problema

Mañana se cerrará un muro sanitario, pero no hay respaldo de una inspección necesaria. Si se cubre una instalación sin verificarla, descubrir una falla después podría obligar a abrir el muro y rehacer el trabajo.

### Qué haría el agente

Cruza la planificación próxima con el estado de inspecciones y documentos. Si detecta una actividad que debería esperar una aprobación, solicita la evidencia y notifica a los responsables. Cuando la recibe, prepara la revisión. Solo una persona autorizada puede liberar la partida.

### Demo en tres minutos

1. Se importa la planificación de un departamento y su lista de controles, definida por un experto.
2. El agente detecta que el cierre está próximo y falta el registro de una prueba de estanqueidad.
3. Solicita el documento, recibe uno que pertenece a otro departamento y lo observa.
4. Recibe el respaldo correcto, deriva al inspector y registra la aprobación humana.

**Ejemplo ficticio:** ocho departamentos con un posible costo de demolición, reparación y reconstrucción de $350.000 cada uno representarían una exposición de $2,8 millones. No implica que el retrabajo vaya a ocurrir ni que lo hayamos evitado.

### MVP mínimo

- Una planilla de planificación.
- Un único tipo de instalación, con requisitos validados.
- Carga de documentos y fotos como respaldo, sin inspección automática de su contenido técnico.
- Bandeja de solicitudes y flujo de liberación humana.

Sin BIM, visión artificial avanzada, sensores ni certificación estructural. No afirmar que una instalación es segura por tener una fotografía o un documento.

### ¿Qué lo hace competitivo?

El Decreto 236 del MINVU/SERVIU contempla la recepción técnica de partidas definidas por el SERVIU. Las exigencias concretas antes de cubrirlas deben confirmarse con el manual y el profesional responsable. PlanRadar ya ofrece puntos de control por etapas; herramientas locales también gestionan inspecciones. Nuestra hipótesis consiste en coordinar proactivamente los trabajos próximos y sus respaldos sin exigir cambiar los sistemas que usa la empresa.

### Las cinco preguntas

| Pregunta | Respuesta |
|---|---|
| Dueño | Encargado de calidad o jefe de obra, con inspector autorizado. |
| Cuándo actúa | Al acercarse una actividad de cierre o llegar un respaldo. |
| Hasta dónde llega | Solicita, verifica datos documentales y deriva para aprobación. |
| Cómo se corrige | El inspector revisa los requisitos y autoriza o rechaza. |
| Qué necesita | Planificación, reglas de inspección, evidencias y responsables. |

## Una regla para las tres

La IA interpreta documentos y mensajes; las reglas de negocio verifican fechas, montos, identificadores y permisos. Las acciones deben quedar registradas. La demo debe funcionar con entradas nuevas y no limitarse a pantallas precargadas. Las tres historias son ejemplos, no resultados ya construidos o validados.
