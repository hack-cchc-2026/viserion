// present-site-manager-briefing 4.1: isotipo de Leadway como mascota minimalista.
// El ánimo sale del estado real del agente; la animación vive en globals.css.

export type MascotMood = "trabaja" | "listo" | "espera" | "pausa" | "falla";

export function AgentMascot({ mood }: { mood: MascotMood }) {
  return (
    <div
      aria-hidden
      data-animo={mood}
      className="mascota relative grid size-24 shrink-0 place-items-center rounded-4xl bg-superficie text-texto"
    >
      <span className="mascota-halo absolute -inset-1.5 rounded-4xl border-2" />
      <svg viewBox="0 0 64 64" className="size-13 overflow-visible">
        <g fill="currentColor">
          <rect className="barra b1" x="0" y="13.2" width="38" height="8.4" rx="1" />
          <rect className="barra b2" x="12.5" y="27.8" width="37.3" height="8.4" rx="1" />
          <rect className="barra b3" x="0" y="42.4" width="38" height="8.4" rx="1" />
          <path className="corchete" d="M43.9 7.7H64V56.3H43.9V46.3H53.9V17.8H43.9Z" />
        </g>
      </svg>
    </div>
  );
}
