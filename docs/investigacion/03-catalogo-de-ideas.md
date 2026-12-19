# 03 · Catálogo de ideas y cómo las refinamos

No son productos que debamos construir todos. Este catálogo conserva las ideas exploradas para evitar repetir la investigación y para que el equipo pueda proponer mejoras. Los nombres son provisionales.

## Logística, compras y obra

| Idea | Qué haría el agente | Qué nos hizo refinarla |
|---|---|---|
| **Reagenda** (2/3) | Interpreta retrasos de proveedores, identifica actividades afectadas, solicita alternativas y propone una recuperación. | Evolución de Destraba; BorK ya hace seguimiento de compras. El valor debe estar en resolver el impacto en obra. |
| **Destraba / Obra 72** (2) | Extrae restricciones de reuniones, asigna responsables y persigue los antecedentes pendientes antes de las próximas actividades. | Muy alineada con las bases, pero es probable que haya propuestas parecidas. Reagenda acota el caso a retrasos de suministro. |
| **Antes de Tapar** (2) | Contrasta próximas actividades con inspecciones pendientes y coordina su liberación. | No analizar calidad estructural con imágenes. PlanRadar y herramientas locales ya gestionan inspecciones; la hipótesis es unir planificación y control de calidad. |
| **Relevo** (2/3) | Antes de una compra, identifica excedentes compatibles en otra obra y prepara una transferencia. | MeSobra y plataformas europeas ya facilitan reutilización. Requiere inventario confiable y confirmación de disponibilidad. |
| **Arriendo Cero** (2/3) | Identifica equipos arrendados que dejaron de ser necesarios y gestiona su devolución. | Fácil de construir. Control ObraX ya ofrece alertas similares; hay que validar si gestionar la devolución añade valor. |
| **Recepción** (2) | Contrasta una guía de despacho con la orden de compra y gestiona diferencias documentadas. | Comstruct es un referente directo. Acotar a cantidades o productos incorrectos, sin certificar calidad. |
| **Compra Exacta** (2/3) | Compara especificaciones, unidades, cotizaciones y cantidades antes de comprar. | Mercado con alta competencia; evitar comparación de precios sin equivalencia técnica. |
| **Abastecimiento preventivo** (2) | Anticipa faltantes usando inventario y planificación; prepara una solicitud de compra. | Datos de inventario y consumo pueden estar desactualizados. No desarrollar pronósticos complejos para el MVP. |
| **Garantía de postventa** (2) | Encuentra patrones en reclamos de proyectos anteriores y avisa a obras activas. | Originalmente llamada Garantía Viva; renombrada para distinguirla de las garantías bancarias. Requiere datos históricos difíciles de conseguir. |

## Finanzas, contratos y administración

| Idea | Qué haría el agente | Qué nos hizo refinarla |
|---|---|---|
| **Garantía Viva** (3) | Reacciona a modificaciones de contrato y revisa vigencia o cobertura de las garantías correspondientes. | Más específica que un calendario de vencimientos. No emite ni modifica garantías reales. Validar frecuencia con Finanzas. |
| **CobroListo** (3) | Lee requisitos de un estado de pago, detecta respaldos faltantes o incorrectos, los solicita y arma un expediente corregido. | Siteline, Sisip y SubCheck cubren partes importantes del flujo. Acotamos a prevenir rechazos, sin ERP ni facturación. |
| **PagoListo / ObraFlow** (3) | Concilia contrato, avance, cobros anteriores y monto solicitado; prepara observaciones. | Idea inicial que aprovecha reglas financieras; necesita datos comparables y controles contra errores. No confundir con CobroListo, que es documental. |
| **Adicional** (3) | Detecta solicitudes de trabajo fuera del alcance contractual, prepara valorización y solicitud de aprobación. | Clearstory, TrunkChange y otros productos ya exploran este flujo. Requiere precios y revisión contractual. |
| **Libera** (3) | Identifica retenciones que podrían recuperarse, reúne antecedentes y prepara solicitud. | Menos frecuente que un estado de pago mensual. Las condiciones varían; una recepción parcial no siempre habilita devolución. |
| **Aviso a Tiempo** (3) | Detecta hechos que podrían requerir una notificación contractual y prepara aviso con evidencia y plazo. | Document Crunch y otros productos similares. El cálculo de plazo debe tener reglas verificadas y revisión profesional. |
| **Pago Seguro** (3) | Detecta instrucciones de cambio de cuenta bancaria o inconsistencias en beneficiarios y abre un caso de verificación. | No puede comprobar titularidad o cesiones reales sin fuentes autorizadas. No mueve dinero. |
| **Último Aviso** (3) | Detecta diferencias en facturas recibidas y gestiona antecedentes antes de vencer un plazo de reclamo. | Competencia existente y reglas tributarias que deben comprobarse para cada escenario. |
| **FinanciaListo** (3) | Reúne los documentos necesarios para solicitar financiamiento de avances ejecutados. | Doxa muestra el valor de este flujo en Asia. No ofrecer crédito ni simular aprobaciones bancarias reales. |
| **Liquidez / errores administrativos** (3) | Cruza compromisos, ingresos proyectados y pagos; identifica faltantes de caja o posibles duplicados. | Fácil de explicar, pero requiere datos financieros confiables. Separar pronóstico de auditoría para no abrir demasiado el alcance. |

## Desarrollo del proyecto

| Idea | Qué haría el agente | Qué nos hizo refinarla |
|---|---|---|
| **Efecto Dominó** (1) | Recibe una nueva versión de especificaciones y busca compras, actividades y responsables afectados. | Inspirado en trazabilidad de cambios. Limitar a documentos de texto y partidas identificables; no interpretar BIM complejo. |
| **PlanoVigente** (1) | Detecta versiones obsoletas de planos y solicita confirmación de actualización a responsables. | Más fácil que detectar interferencias geométricas, aunque necesita control de documentos existente. |
| **LicitaCheck** (1) | Lee bases de licitación, contrasta requisitos y solicita documentos faltantes. | Buena disponibilidad de insumos públicos; fuerte competencia en análisis de licitaciones. |

## Cómo llegamos a las finalistas

| Etapa de la investigación | Qué priorizamos | Por qué cambiamos |
|---|---|---|
| Primera | ObraFlow, Destraba, Adicional | Buen impacto económico y facilidad de demostración. |
| Hackathons de construcción | Relevo, Antes de Tapar, Efecto Dominó | Vimos el valor de prevenir errores concretos y mostrar evidencia. |
| Procesos administrativos | CobroListo, Libera | Encontramos respaldo en contratos públicos; el MVP documental parecía sencillo. |
| Competencia internacional | Antes de Tapar, Aviso a Tiempo, Relevo | CobroListo se parecía demasiado a soluciones existentes. |
| Banca, compras y logística de EE. UU., Europa y Asia | Reagenda, Garantía Viva, Antes de Tapar | Ampliamos el mercado de inspiración y priorizamos acciones autónomas con alcance realista. |

No descartamos las ideas por tener competidores. Las dejamos en reserva cuando exigen más datos, tienen riesgos de adopción o su diferenciación aún es débil. La última selección es provisional.

**Nota:** los números entre paréntesis son tracks sugeridos. La compatibilidad final depende del desafío y de la validación de los mentores.
