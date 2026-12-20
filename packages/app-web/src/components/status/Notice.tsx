import { CircleCheck, Info, OctagonX, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export type NoticeTone = "info" | "success" | "error";

const toneStyles: Record<NoticeTone, { icon: LucideIcon; iconClass: string; role: "status" | "alert" }> = {
  info: { icon: Info, iconClass: "text-acento!", role: "status" },
  success: { icon: CircleCheck, iconClass: "text-estado-ok!", role: "status" },
  error: { icon: OctagonX, iconClass: "text-estado-critico!", role: "alert" },
};

type NoticeProps = {
  tone: NoticeTone;
  id?: string;
  children: ReactNode;
};

export function Notice({ tone, id, children }: NoticeProps) {
  const { icon: Icon, iconClass, role } = toneStyles[tone];

  return (
    <Alert id={id} role={role} className="px-3 py-3">
      <Icon aria-hidden className={iconClass} />
      <AlertDescription className="text-sm text-foreground">{children}</AlertDescription>
    </Alert>
  );
}
