import { CircleCheck, CircleDashed, CircleHelp, OctagonX, TriangleAlert, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export type BlockStatus = "covered" | "at_risk" | "short" | "unverified" | "unknown";

const statusStyles: Record<
  BlockStatus,
  { variant: "success" | "warning" | "destructive" | "secondary" | "outline"; icon: LucideIcon; label: string; className?: string }
> = {
  covered: { variant: "success", icon: CircleCheck, label: "Cubierta" },
  at_risk: { variant: "warning", icon: TriangleAlert, label: "En riesgo" },
  short: { variant: "destructive", icon: OctagonX, label: "Faltante" },
  unverified: { variant: "secondary", icon: CircleHelp, label: "Por verificar", className: "border-border" },
  unknown: { variant: "outline", icon: CircleDashed, label: "Desconocido", className: "border-dashed" },
};

export const BLOCK_STATUS_ORDER: BlockStatus[] = ["short", "at_risk", "unverified", "unknown", "covered"];

type BlockStatusBadgeProps = {
  status: BlockStatus;
  label?: string;
};

export function BlockStatusBadge({ status, label }: BlockStatusBadgeProps) {
  const { variant, icon: Icon, label: defaultLabel, className } = statusStyles[status];

  return (
    <Badge variant={variant} className={className}>
      <Icon aria-hidden />
      {label ?? defaultLabel}
    </Badge>
  );
}
