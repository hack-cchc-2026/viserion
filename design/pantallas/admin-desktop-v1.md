# Administración · desktop · v1

Vista de escritorio de Ana (rol `admin`, administradora de obra y dueña del agente). Está en la página 2, "Desktop · Ana (admin)", del canvas "Leadway · flujos" en Claude. Se basa en `prototypes/reagenda-demo.html`, con la marca y los tokens de Leadway.

## Estructura

- **Barra superior**: obra (Edificio Caso Cero, sintético), fecha y versión del plan, estado del agente (Agente activo / Agente en pausa), "Revisar ahora", "Pausar agente" / "Reanudar agente", y Ana con su rol.
- **Menú lateral**: Tablero de partidas, Datos de la obra, Plan de la semana, Parte diario, Registro de P-TAB y el chat de cada persona (Carla, Rosa, Luis, Paula, Diego, Marta). Bajo 840 px el menú pasa arriba.
- **Contenido**:
  - **Tablero**: partida, avance, estado, por qué y a quién se avisó (P-TAB con plan cambiado, P-CER en riesgo, P-PIN por verificar, P-MOL cubierta).
  - **Datos de la obra**: archivos cargados, lo que el agente encontró antes de guardar y la versión 1 confirmada por Ana.
  - **Plan de la semana**: cuadrilla de Luis en versión 2, con los bloques que cambiaron al piso 6.
  - **Parte diario**: P-MOL con 30 de 40 m hechos hoy, 65 % real frente a 70 % previsto.
  - **Registro de P-TAB**: cada paso con hora y autor, desde la revisión de las 08:00 hasta el plan versión 2.
  - **Chats**: conversación del agente con cada persona, solo lectura.

## Pantallas en el canvas

Tablero (interactivo), registro, agente pausado, chat de Carla y tablero en modo oscuro.

## Reglas para implementar

- La pausa la confirma el servidor y queda en el registro atribuida a Ana. Con el agente pausado, "Revisar ahora" no envía nada y queda anotado que estaba en pausa.
- Si el servidor rechaza una operación, se informa y se conserva el último estado confirmado.
- El historial y los controles son solo para `admin`; terreno recibe acceso denegado.
- Tablas con scroll horizontal en pantallas angostas; cifras con `tabular-nums`.

## Componentes

Barra (header propio + Badge + Button), menú (Sidebar o lista de Button ghost), tablero (Table + [EstadoPartida](../ds/componentes/EstadoPartida.md) como Badge + Progress), datos (Card), registro ([EventoHistorial](../ds/componentes/EventoHistorial.md)), chats ([MensajeChat](../ds/componentes/MensajeChat.md)), avisos ([Aviso](../ds/componentes/Aviso.md), Sonner), estado del agente ([EstadoAgente](../ds/componentes/EstadoAgente.md)).

## Datos

Textos, archivos y horas del registro vienen del prototipo `reagenda-demo.html`. Cambios frente al prototipo: el nombre de la obra es el del caso cero sintético (el prototipo decía Edificio Los Aromos) y los estados usan las etiquetas del design system (Cubierta, En riesgo, Faltante, Por verificar) en vez de verde, amarillo y rojo. P-CER figura "dentro de la ventana" sin fecha, como en `docs/DEFINICION-FUNCIONAL.md`. Los mensajes de los chats de Carla, Luis, Paula, Diego y Marta están escritos a partir del registro del prototipo.
