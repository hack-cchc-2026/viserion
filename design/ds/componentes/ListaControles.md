# ListaControles

Lista de los controles que debe cumplir un frente alternativo, cada uno con ícono y texto: cumple, por confirmar o bloqueado.

**Base shadcn**: lista propia dentro de `CardContent`, con íconos de `lucide-react`. No necesita componente de shadcn.

**Estado**: propuesta de diseño v1.

**Estados**: cumple (`CircleCheck`, `lw-green`), por confirmar con su responsable (`CircleDashed`, `lw-amber`), bloqueado con el motivo (`OctagonX`, `lw-red`).

**Reglas**
- Los controles son los del motor: material compatible libre, predecesoras, liberación, restricciones y cuadrilla apta y disponible.
- Con un control por confirmar, la propuesta no se puede aprobar: el Boton primario queda deshabilitado y la fila nombra al responsable.
- El texto va en el rol `texto`; el color está solo en el ícono.

**Decisión a validar con diseño**: en modo oscuro los íconos rojo, ámbar y verde quedan entre 2,8:1 y 3,6:1 sobre el fondo. El rojo no llega al 3:1 que piden los íconos.

**Fuente**: requisito "Elegibilidad del frente" (`openspec/changes/coordinate-material-shortage/specs/work-readiness/spec.md`); `.checks` de `prototypes/reagenda-chat.html`.
