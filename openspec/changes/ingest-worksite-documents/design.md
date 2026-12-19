# Design

## Context

S0 publica entradas versionadas mediante el [contrato v1.1 propuesto](../coordinate-material-shortage/design.md). Su delta actual describe la carga de datos estructurados. La carga de archivos como evidencia se atribuye a S0 [R], pero aún falta acordar cómo se identifican y recuperan sus versiones. S10 empieza cuando ese punto de entrada está disponible. El [brief técnico](../../../docs/arquitectura/tech-stack/rag-document-understanding.md) sirve de referencia para evaluar RAGFlow. El prototipo de documentos usa la obra OB-24 y es previo al piloto propuesto de P-TAB.

## Goals / Non-Goals

Obtener un borrador revisable para S0 y conservar el vínculo desde cada dato propuesto hasta su fuente. El cálculo de cobertura sigue en S1. La comparación entre revisiones de diseño y la conciliación de guías tienen alcances propios.

## Decisions

1. **Activación y permisos.** Tras cargar el archivo, oficina técnica solicita analizar una versión concreta. El servidor resuelve la obra y los permisos antes de leer el original o consultar un índice. El servicio de análisis dispone de lectura acotada a esa obra y devuelve sugerencias. La aceptación y la confirmación de S0 usan acciones autenticadas separadas.
2. **Extracción primero.** Para tablas estructuradas, leer las filas pertinentes de forma determinista. Para EETT o cubicaciones en PDF, comparar un extractor sobre el documento identificado con RAGFlow v1.1.0 para lectura de tablas, OCR y localización de pasajes. Usar una salida tipada con evidencia cuando intervenga un modelo. La muestra de búsqueda semántica puede orientar la revisión, pero las cantidades y su completitud se comprueban sobre las filas o páginas pertinentes del documento identificado. [API de RAGFlow](https://ragflow.io/docs/v1.1.0/http_api_reference), [salidas estructuradas de AI SDK](https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data).
3. **Relaciones y publicación.** Reagenda conserva los IDs y la autoridad sobre los vínculos. Validar por `workId`, revisión, IDs de partida, frente y material, unidad y valores permitidos. La similitud textual puede sugerir opciones. Una coincidencia ambigua queda para oficina técnica. La aceptación entrega un borrador idempotente al flujo de F1 y conserva evidencia mediante los campos de procedencia de S0. El administrador confirma la revisión y S1 puede recalcular con el mismo contrato.
4. **Selección del adaptador.** Comparar ambos enfoques con archivos sintéticos de P-TAB y una referencia ambigua. Registrar tipos y vínculos correctos, filas esperadas frente a extraídas, errores de unidad o cantidad, citas verificables y tiempo de revisión. Adoptar RAGFlow si recupera evidencia adicional útil para oficina técnica y la prueba cumple los bloqueos. Si se usa, preferir REST al inicio para controlar lectura paginada por documento. Reservar MCP para una necesidad de consulta exploratoria con alcance resuelto por el servidor. Según la documentación, omitir el conjunto en MCP amplía la búsqueda a todos los conjuntos accesibles por la cuenta. [Referencia de herramientas MCP](https://ragflow.io/docs/v1.1.0/mcp_tools).

| Intercambio propuesto | Productor → consumidor | Datos mínimos |
|---|---|---|
| Archivo fuente | S0 → S10 | Identidad de obra, archivo y versión, referencia al original con permisos, procedencia. Definir y acordar este intercambio antes de integrar. |
| Sugerencia revisable | S10 → oficina técnica | Tipo, datos con unidad, candidatos de la obra, ubicación verificable, estado de revisión y conflictos. |
| Borrador aceptado | S10 → S0 | IDs confirmados, datos normalizados, vínculo al dato de origen, actor y momento de revisión. S0 conserva el control de su revisión y de la confirmación. |
| Revisión confirmada | S0 → S1, S2 y S4 | Entradas estructuradas y evidencia del contrato v1.1. Ningún campo nuevo exigido por S10 en este consumo. |

## Risks / Trade-offs

- **Índice incompleto o lectura fallida.** Informar el fallo o marcar para revisión. Un reintento sobre el mismo archivo y versión conserva una sola entrega de cada dato aceptado. El entorno de RAGFlow y el procesamiento OCR tienen costes operativos que se miden fuera de las cuatro horas. [Requisitos recomendados de RAGFlow](https://ragflow.io/docs/v1.1.0/).
- **Texto no confiable.** Tratar contenido y metadatos del archivo como datos, aplicar límites de procesamiento y mantener fuera del analizador las operaciones de envío y aprobación. Verificar permisos de obra tanto al solicitar como al aceptar. Procesar material sintético o autorizado en un entorno acordado.
- **Evidencia desactualizada.** Comprobar la versión de origen y el destino en la aceptación. Si cambia el origen o hay conflicto, volver a revisión. El sistema mantiene operativa la carga estructurada si el procesamiento documental está desactivado.
