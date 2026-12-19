# Reagenda · Auditoría y separación de repositorios

Corte local del 18 de diciembre de 2026. Este repositorio conserva la investigación. Viserion aloja exclusivamente el desarrollo. Los textos históricos describen hipótesis y momentos distintos. No sustituyen a OpenSpec.

## Inventario y decisión de conservación

Base de hackathon-cchc en `e7ba6823a08caf25b21dc272e8b0ef616ad91e5d`, más seis rutas en el índice. Inventario previo de 686 archivos, incluidos los preparados. Respaldo local `backup/main-pre-openspec-e7ba682` y parche separado `respaldo-indice-e7ba682.patch` en la carpeta superior. La rama no incluye el índice. Viserion partió de `8e74bec` con solo README y respaldo `backup/main-pre-openspec-8e74bec`.

| Rutas originales | Cantidad | Tratamiento |
|---|---:|---|
| README, AGENTS, CONTEXT, IDEAS | 4 | Conservar como contexto histórico. No editar el README preparado por el equipo. |
| docs/investigacion, incluidos historial y propuestas | 22 | Conservar fuentes, alternativas y versiones. Sintetizar solo hallazgos aplicables. |
| arquitectura.html y arquitecturas/ | 22 | Conservar visor, instrucciones, regenerador y cinco grupos de fuente JSON, HTML, SVG en JS y comprobante. |
| reagenda-chat.html | 1 | Conservar como guion de interacción. |
| reagenda-documentos.html y documentos/ | 5 | Conservar HTML, estilos, carga, servicio y datos de ejemplo en el índice. |
| .claude/skills y skills-lock.json | 622 | Archify, archify-pr y arquitectura-agente son herramientas editoriales. No portar ni ejecutar. |
| .idea/ y .gitignore | 10 | Conservar en origen. No trasladar configuración del IDE. |

**Movimientos y borrados propuestos tras separar repositorios: ninguno.** Las ideas descartadas quedan fuera de Viserion. Eliminar sus originales rompería la historia de selección y las pestañas del visor. Cualquier depuración posterior requiere autorización. No copiar prototipos ni importar ramas de investigación. El archivo es consultable sin regenerar diagramas.

## Evidencia y decisiones

| Fuente original | Lectura que conviene retener | Límite |
|---|---|---|
| [Evento](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/CONTEXT.md), [bases](investigacion/01-bases-y-estrategia.md), [fuentes](investigacion/06-fuentes.md) | Priorizar demo verificable, cinco preguntas del agente y trazabilidad del trabajo durante el evento. | Confirmar horario de cierre y declarar trabajo previo según bases. |
| [Índice](investigacion/00-LEEME.md), [historial](investigacion/historial/primera-ronda.md), [catálogo](investigacion/03-catalogo-de-ideas.md), [finalistas](investigacion/04-propuestas-finalistas.md), [decisión](investigacion/05-decision-y-plan.md), [ideas](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/IDEAS.md) | Evolución desde reacción al atraso y búsqueda de proveedores hacia prevención por actividad. | Rankings y preferencia provisional superados por el encargo de Reagenda. |
| [Comparativa internacional](investigacion/02-investigacion-internacional.md), [validación](investigacion/07-validacion-reagenda.md) | El seguimiento de OC ya tiene competidores como BorK. Probar recuperación del trabajo y anticipación. | Sin prueba de exclusividad ni disposición a pagar. |
| [Entrevista](investigacion/10-entrevista-y-validacion-de-campo.md), A1–A8 y §§4–5 | El abastecimiento escalonado depende del consumo. Preservar línea base y distinguir compromiso de recepción. | Un profesional, ocho transcripciones sin audios originales disponibles. Los 30.000 m² son ilustrativos. Una curva S exige ponderaciones. |
| [Mentoría](investigacion/14-mentoria-reagenda.md) | Separar ejecutor, suministro y plazo. Recalcular con versión y unidad. Una sala subcontratada puede no tener OC propia. | Los casos de 40→44 m² y sala martes→jueves son pruebas sugeridas por el equipo. |
| [Mentoría, EETT y roles](investigacion/14-mentoria-reagenda-y-eett.md) | EETT para restricciones y aprobaciones, cubicación para cantidad, plan para fecha. Revisar aptitud y quién confirma el cambio de cuadrilla. | La partida completa de p. 6 es una condición particular. No universalizarla. Los dos documentos 14 son complementarios. |
| [Encaje](investigacion/12-encaje-track-reagenda.md), [priorización](investigacion/13-priorizacion-bim-y-nuevas-oportunidades.md) | La investigación recomienda Track 2 con cruce al 3. BIM queda opcional. | Viserion declara cadena de valor. Vichi debe verificar la inscripción efectiva. |
| [Propuesta](investigacion/propuestas/reagenda.md), [arquitectura](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/arquitectura.html), [fuente](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/arquitecturas/fuentes/reagenda.json) | §§4, 5 y 13 concentran el flujo, responsabilidades y contratos sugeridos. | Ninguna tabla de stack o de API constituye una implementación. |

### Conocimiento reutilizable de alternativas

- [Garantías](investigacion/08-validacion-garantia-viva.md) y [propuesta](investigacion/propuestas/garantia-viva.md) aportan la comparación de versiones y la verificación del documento resultante.
- [Inspecciones](investigacion/09-validacion-antes-de-tapar.md) y [propuesta](investigacion/propuestas/antes-de-tapar.md) aportan liberación por unidad, evidencia y controles previos a ejecutar.
- [Vialidad](investigacion/11-validacion-planificacion-impacto-vial.md) y [propuesta](investigacion/propuestas/ventana-vial.md) distinguen escenarios simulados de efectos medidos. [Cambio con impacto](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/arquitecturas/fuentes/cambio-con-impacto.json) aporta trazabilidad entre revisión y consecuencias. No abrir líneas de producto adicionales.

## Código y contradicciones

- [Chat](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/reagenda-chat.html) usa HTML, CSS y JavaScript con ocho pasos, roles, grupos y avisos prefijados. Los botones avanzan el guion. No hay motor de IA ni envíos. El historial de Git retiró al capataz del flujo y asignó al subcontratista la confirmación de su cuadrilla.
- [Documentos](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/reagenda-documentos.html) tiene [cola y revisión](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/documentos/carga.js), [lectura local](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/documentos/servicio.js) y [ejemplos](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/documentos/demo.js). Rechaza archivos vacíos o mayores de 20 MB, compara hashes, examina hasta 64 KiB de texto, utiliza firmas y reconoce muestras conocidas. La validación restringe la obra a OB-24. El reemplazo retira la fila anterior. No hay historial durable, OCR general ni API.
- El cruce usa la primera discrepancia de fecha y condiciones específicas de OC-SIM-005. D101 y D102 son una sugerencia escrita, sin comprobación dinámica de liberación. No reutilizar como cálculo general. El README histórico afirma que aún no hay código, aunque ya existen ambos prototipos.
- [Visor y generación](https://github.com/OEPO/hackathon-cchc/blob/af9914063ed593ec32263a5debecf62ce4714b3e/arquitecturas/LEEME.md) distinguen JSON editable de resultados generados. El comprobante valida un diagrama. No acredita el producto. La propuesta menciona pnpm, Turborepo, Next.js, TypeScript, Prisma, SQLite, Anthropic y Zod. El chat menciona AI SDK y las fuentes alternan Telegram, correo y WhatsApp. No hay manifiesto de aplicación ni decisión vinculante de stack o canal.
- No mezclar el ejemplo de puertas de marzo, el de planchas de diciembre ni los dos de mentoría. La prueba inicial sugerida usa planchas. Queda por contrastar con terreno el acceso a datos, vigencia del stock, autoridad efectiva, disponibilidad de cuadrillas y valor de la recuperación. No afirmar días ahorrados.

## Destino y orden de trabajo

En Viserion mantener README, AGENTS, CLAUDE, .gitignore, integraciones locales y openspec/{config.yaml,specs,changes}. Crear apps/ al iniciar la aplicación y packages/ al compartir módulos. Diferir services/ e infrastructure/ hasta necesitarlos. El único cambio propuesto es `coordinate-material-shortage`. Consultar allí design.md, tasks.md y deltas para los criterios normativos.

| Capacidad propuesta | Alcance original absorbido |
|---|---|
| worksite-inputs | document-ingestion y data-validation acotados a datos estructurados. project-management se limita a identificar una obra. |
| supply-confirmation | supplier-management acotado al compromiso y data-extraction de mensajes. ai-agent atraviesa el flujo. |
| work-readiness | material-requirements, constraint-detection y scheduling local, sin optimizador global. |
| decision-center | decisión, notifications internas y audit-trail de sesión. |

Primero Vichi revisa guion y track, Mike y Seba acuerdan ejecución con Oscar y Nico cierra el contrato con Mike. Luego datos, interpretación, reglas y vistas pueden avanzar con ejemplos comunes. Integrar primero respuesta y cálculo, después decisión e historial. Vichi verifica el recorrido y el equipo contrasta cada escenario antes de archivar.

Auditoría estática del árbol local. Se preservan las fuentes originales sin revalidar enlaces externos, ejecutar prototipos ni certificar dependencias editoriales. Los repositorios separados no requieren rutas relativas entre clones.
