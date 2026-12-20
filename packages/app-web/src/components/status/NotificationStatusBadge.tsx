import {
  CircleCheck,
  CircleDashed,
  CirclePause,
  Clock,
  Lock,
  OctagonX,
  Sparkles,
  TriangleAlert,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { NotificationStatus } from "@/lib/contracts/inbox.schemas";

const statusStyles: Record<
  NotificationStatus,
  { variant: "success" | "warning" | "destructive" | "secondary" | "outline"; icon: LucideIcon; label: string; className?: string }
> = {
  short: { variant: "destructive", icon: OctagonX, label: "Faltante" },
  open: { variant: "outline", icon: Sparkles, label: "Vigente" },
  blocked: { variant: "secondary", icon: Lock, label: "Bloqueada por la pausa", className: "border-border" },
  awaiting: { variant: "warning", icon: Clock, label: "Esperando conformidad" },
  applied: { variant: "success", icon: CircleCheck, label: "Aplicada" },
  rejected: { variant: "secondary", icon: XCircle, label: "Rechazada", className: "border-border" },
  at_risk: { variant: "warning", icon: TriangleAlert, label: "En riesgo" },
  unknown: { variant: "outline", icon: CircleDashed, label: "Desconocido", className: "border-dashed" },
  paused: { variant: "secondary", icon: CirclePause, label: "Pausado", className: "border-border" },
};

export function NotificationStatusBadge({ status }: { status: NotificationStatus }) {
  const { variant, icon: Icon, label, className } = statusStyles[status];

  return (
    <Badge variant={variant} className={className}>
      <Icon aria-hidden />
      {label}
    </Badge>
  );
}
