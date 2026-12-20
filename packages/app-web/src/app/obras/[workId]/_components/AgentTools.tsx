import { Bell, Check, HardHat, ShoppingCart, Truck, Warehouse, type LucideIcon } from "lucide-react";
import { BRIEFING_TOOL_GROUPS, type ToolGroup } from "@/lib/contracts/briefing.schemas";
import { cn } from "@/lib/utils";

// present-site-manager-briefing 4.1: las cinco herramientas del agente. Se encienden cuando las usa:
// así se ve que Leadway actúa con sus herramientas, no que solo conversa.

const TOOLS: Record<ToolGroup, { label: string; icon: LucideIcon }> = {
  compras: { label: "Compras", icon: ShoppingCart },
  bodega: { label: "Bodega", icon: Warehouse },
  proveedores: { label: "Proveedores", icon: Truck },
  cuadrillas: { label: "Cuadrillas", icon: HardHat },
  avisos: { label: "Avisos", icon: Bell },
};

export function AgentTools({ active, used }: { active: ToolGroup | null; used: ToolGroup[] }) {
  return (
    <ul aria-label="Herramientas del agente" className="mt-5 flex flex-wrap justify-center gap-1.5">
      {BRIEFING_TOOL_GROUPS.map((group) => {
        const { label, icon: Icon } = TOOLS[group];
        const state = active === group ? "activa" : used.includes(group) ? "usada" : "libre";
        const ShownIcon = state === "usada" ? Check : Icon;
        return (
          <li
            key={group}
            data-estado={state}
            className={cn(
              "herramienta relative inline-flex h-8 items-center gap-1.5 rounded-full border border-texto/10 pr-3 pl-2.5 text-sm text-texto/75 transition-colors",
              state === "activa" && "border-acento bg-acento/15 text-texto",
              state === "usada" && "border-acento/45 text-texto",
            )}
          >
            <span className="herramienta-halo absolute -inset-1 rounded-full border-2" aria-hidden />
            <ShownIcon aria-hidden className={cn("size-4", state === "usada" ? "text-acento" : "opacity-70")} />
            {label}
            {state !== "libre" && <span className="sr-only">{state === "activa" ? " (usando ahora)" : " (usada)"}</span>}
          </li>
        );
      })}
    </ul>
  );
}
