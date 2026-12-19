# Tasks

Responsables sugeridos. P0 bloquea la demo. P1 cubre variantes antes del cierre. Los números entre paréntesis indican dependencias. Usar el [contrato v1](design.md) y los escenarios de cada capacidad.

## 1. Acuerdos P0

- [ ] 1.1 Vichi (inicio) validar el guion con el equipo. Entregar roles, fechas, alternativa y criterio de éxito aceptados.
- [ ] 1.2 Mike y Seba (inicio) acordar ejecución local con Oscar. Registrar cómo iniciar la demo y qué adaptador de IA se usará, sin incorporar dependencias sin permiso.
- [ ] 1.3 Nico y Mike (1.1) cerrar contrato v1 con Seba y Oscar. Entregar un ejemplo de cada intercambio con IDs enlazables y unidades revisadas.

## 2. Construcción P0 en paralelo tras 1.2 y 1.3

- [ ] 2.1 Nico preparar datos sintéticos. Comprobar 65 + 55, entregas 70 + 50 y stock separado de los frentes alternativos.
- [ ] 2.2 Nico (2.1) validar entradas. Rechazar cruces entre obras y conservar la revisión anterior al fallar.
- [ ] 2.3 Oscar generar consulta interna por responsable. Dos revisiones idénticas producen una sola pregunta.
- [ ] 2.4 Oscar interpretar respuesta en vivo. Entregar dos tramos con fuente o pedir aclaración ante ambigüedad.
- [ ] 2.5 Mike calcular cobertura. Verificar déficit de 50 y variante de 20 reservadas sin doble conteo.
- [ ] 2.6 Mike evaluar frentes. Excluir el 4 tras corrección y distinguir el 6 viable de uno sin liberación conocida.
- [ ] 2.7 Seba presentar evidencia y alternativas con datos de ejemplo. La vista distingue plan, proyección y propuesta.
- [ ] 2.8 Seba modelar decisiones por rol. Aprobar deja pendiente y solo confirmar permite una revisión con reserva y aviso.
- [ ] 2.9 Vichi preparar prueba ciega para el proveedor. Entregar una respuesta inédita y su resultado esperado sin editar código.

## 3. Integración P0

- [ ] 3.1 Mike y Oscar (2.2–2.6) conectar entradas, consulta, interpretación y cálculo. La respuesta cambia el déficit sin aumentar stock.
- [ ] 3.2 Seba y Mike (2.7, 2.8, 3.1) integrar corrección, conformidad e historial. Bloquear versión vencida y confirmar una sola vez aunque se repita el evento.
- [ ] 3.3 Vichi y equipo (2.9, 3.2) ejecutar desde cero. Documentar resultado, intervención humana y límites de simulación con evidencia del flujo completo.

## 4. Verificación P1 antes de archivar

- [ ] 4.1 Nico y Oscar (3.1) verificar conflicto, stock desconocido, mensaje viejo y responsable ausente. Ninguno crea disponibilidad falsa.
- [ ] 4.2 Mike y Seba (3.2) probar rechazo, negativa, rol incorrecto y ausencia de opciones. Preservar plan y reservas.
- [ ] 4.3 Vichi y equipo (3.3, 4.1, 4.2) asociar cada escenario a evidencia, resolver fallos y pasar validación estricta antes de solicitar archivo.
