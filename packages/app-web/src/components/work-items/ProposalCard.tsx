import type { ReactNode } from "react";
import { ControlList, type ControlItem } from "./ControlList";
import { CorrectProposalDialog } from "./CorrectProposalDialog";
import { ProposalOptionsDialog, type ProposalOption } from "./ProposalOptionsDialog";
import { RejectProposalDialog } from "./RejectProposalDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ProposalState = "open" | "awaiting" | "applied" | "replaced" | "rejected" | "expired";

type ProposalCardProps = {
  title: string;
  state: ProposalState;
  stateLabel: string;
  summary: ReactNode;
  checks: ControlItem[];
  note: string;
  frontName: string;
  options: ProposalOption[];
  statusReason?: string;
  canAct: boolean;
  lockedReason?: string;
  busy?: boolean;
  onApprove?: () => void;
  onCorrect?: (reason: string) => void;
  onReject?: (reason: string) => void;
};

const badgeByState = {
  open: "outline",
  awaiting: "warning",
  applied: "success",
  replaced: "secondary",
  rejected: "secondary",
  expired: "secondary",
} as const;

export function ProposalCard({
  title,
  state,
  stateLabel,
  summary,
  checks,
  note,
  frontName,
  options,
  statusReason,
  canAct,
  lockedReason,
  busy,
  onApprove,
  onCorrect,
  onReject,
}: ProposalCardProps) {
  const showActions = canAct && state === "open";
  const locked = Boolean(lockedReason);
  const approvalBlocked = locked || busy || checks.some((check) => check.state !== "met");
  const inactive = state === "replaced" || state === "rejected" || state === "expired";

  return (
    <section
      aria-label={title}
      aria-busy={busy}
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-muted px-3 py-3",
        inactive && "border-dashed bg-background opacity-75",
      )}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{title}</h3>
        <Badge variant={locked && state === "open" ? "secondary" : badgeByState[state]}>{stateLabel}</Badge>
      </header>
      <div className={cn("text-sm leading-relaxed", state === "replaced" && "line-through")}>{summary}</div>
      {statusReason && <p className="text-xs font-medium">{statusReason}</p>}
      {!inactive && <ControlList items={checks} />}
      {!inactive && <p className="text-xs text-muted-foreground">{note}</p>}
      {showActions && lockedReason && <p className="text-xs font-medium">{lockedReason}</p>}
      {showActions && (
        <div className="grid grid-cols-2 gap-2">
          <Button className="col-span-2 h-11" onClick={onApprove} disabled={approvalBlocked}>
            Aprobar
          </Button>
          <CorrectProposalDialog frontName={frontName} disabled={locked || busy} onCorrect={(reason) => onCorrect?.(reason)} />
          <RejectProposalDialog disabled={locked || busy} onReject={onReject} />
          <ProposalOptionsDialog options={options} />
        </div>
      )}
    </section>
  );
}
