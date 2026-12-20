import type { ReactNode } from "react";

/**
 * Acciones de la obra según el cargo.
 * Revisión de Oscar para Seba (present-site-manager-briefing 4.1): «Revisar Partidas» se reemplazó por
 * «Revisar de nuevo» en la vista Leadway. Usa la misma revisión preventiva, ahora por
 * `POST /api/briefing/review`, con sus pasos visibles, y al terminar refresca el tablero de Partidas.
 * Los avisos de pausa y de revisión los muestra el propio informe.
 */
export const WorksiteActions = ({ children }: { children: ReactNode }) => (
  <div role="group" aria-label="Acciones de la obra" className="flex shrink-0 gap-2">
    {children}
  </div>
);
