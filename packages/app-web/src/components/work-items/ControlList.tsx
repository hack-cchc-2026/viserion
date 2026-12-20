import { CircleCheck, CircleDashed, OctagonX, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ControlState = "met" | "pending" | "blocked";

export type ControlItem = {
  label: string;
  state: ControlState;
  detail?: string;
};

const controlStyles: Record<ControlState, { icon: LucideIcon; iconClass: string; srLabel: string }> = {
  met: { icon: CircleCheck, iconClass: "text-estado-ok", srLabel: "Cumple" },
  pending: { icon: CircleDashed, iconClass: "text-estado-alerta", srLabel: "Por confirmar" },
  blocked: { icon: OctagonX, iconClass: "text-estado-critico", srLabel: "Bloqueado" },
};

export function ControlList({ items }: { items: ControlItem[] }) {
  return (
    <ul className="flex flex-col gap-1 text-xs">
      {items.map(({ label, state, detail }) => {
        const { icon: Icon, iconClass, srLabel } = controlStyles[state];
        return (
          <li key={label} className="relative flex items-start gap-2">
            <Icon aria-hidden className={cn("mt-px size-4 shrink-0", iconClass)} />
            <span>
              <span className="sr-only">{srLabel}: </span>
              {label}
              {detail && <span className="block text-muted-foreground">{detail}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
