# ListaControles

Lista de los controles que debe cumplir un frente alternativo, cada uno con ícono y texto: cumple, por confirmar o bloqueado.

**Base shadcn**: lista propia dentro de `CardContent`, con íconos de `lucide-react`. No necesita componente de shadcn.

**Estado**: propuesta de diseño v1.

**Estados**: cumple (`CircleCheck`, `estado-ok`), por confirmar con su responsable (`CircleDashed`, `estado-alerta`), bloqueado con el motivo (`OctagonX`, `estado-critico`).

**Reglas**
- Los controles son los del motor: material compatible libre, predecesoras, liberación, restricciones y cuadrilla apta y disponible.
- Con un control por confirmar, la propuesta no se puede aprobar: el Boton primario queda deshabilitado y la fila nombra al responsable.
- El texto va en el rol `texto`; el color está solo en el ícono.

**Modo oscuro (propuesta v2)**: los íconos usan los roles de estado, que en oscuro quedan entre 5,3:1 y 10,7:1 sobre fondo y superficie.

**Fuente**: requisito "Elegibilidad del frente" (`openspec/changes/coordinate-material-shortage/specs/work-readiness/spec.md`); `.checks` de `prototypes/reagenda-chat.html`.
