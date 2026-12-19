import type { ReactNode } from "react";
import { ControlList, type ControlItem } from "./ControlList";
import { RejectProposalDialog } from "./RejectProposalDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ProposalState = "open" | "awaiting" | "applied" | "replaced" | "expired";

type ProposalCardProps = {
  title: string;
  state: ProposalState;
  stateLabel: string;
  summary: ReactNode;
  checks: ControlItem[];
  note: string;
  statusReason?: string;
  canAct: boolean;
  onApprove?: () => void;
  onCorrect?: () => void;
  onReject?: (reason: string) => void;
  onShowOptions?: () => void;
};

const badgeByState = {
  open: "outline",
  awaiting: "warning",
  applied: "success",
  replaced: "secondary",
  expired: "secondary",
} as const;

export function ProposalCard({
  title,
  state,
  stateLabel,
  summary,
  checks,
  note,
  statusReason,
  canAct,
  onApprove,
  onCorrect,
  onReject,
  onShowOptions,
}: ProposalCardProps) {
  const showActions = canAct && state === "open";
  const approvalBlocked = checks.some((check) => check.state !== "met");
  const inactive = state === "replaced" || state === "expired";

  return (
    <section
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-muted px-3 py-3",
        state === "replaced" && "border-dashed bg-background opacity-75",
      )}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{title}</h3>
        <Badge variant={badgeByState[state]}>{stateLabel}</Badge>
      </header>
      <p className={cn("text-sm leading-relaxed", state === "replaced" && "line-through")}>{summary}</p>
      {statusReason && <p className="text-xs font-medium">{statusReason}</p>}
      {!inactive && <ControlList items={checks} />}
      {!inactive && <p className="text-xs text-muted-foreground">{note}</p>}
      {showActions && (
        <div className="grid grid-cols-2 gap-2">
          <Button className="col-span-2 h-11" onClick={onApprove} disabled={approvalBlocked}>
            Aprobar
          </Button>
          <Button variant="outline" className="h-11" onClick={onCorrect}>
            Corregir
          </Button>
          <RejectProposalDialog onReject={onReject} />
          <Button
            variant="outline"
            className="col-span-2 h-11 border-dashed text-muted-foreground"
            onClick={onShowOptions}
          >
            Ver otras opciones
          </Button>
        </div>
      )}
    </section>
  );
}
