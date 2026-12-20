import { Fragment } from "react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export type HistoryEntry = {
  id: string;
  actor: string;
  time: string;
  kind: string;
  summary: string;
  detail?: string;
  planVersion: number;
  superseded?: boolean;
};

export function HistoryTimeline({ entries }: { entries: HistoryEntry[] }) {
  return (
    <ol className="flex flex-col text-sm">
      {entries.map((entry, index) => (
        <Fragment key={entry.id}>
          {index > 0 && <Separator />}
          <li className={cn("flex flex-col gap-1 py-3", entry.superseded && "text-muted-foreground")}>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <time className="lw-tabular text-muted-foreground">{entry.time}</time>
              <span className="font-semibold">{entry.actor}</span>
              <span className="text-muted-foreground">{entry.kind}</span>
              <Badge variant="outline" className="ml-auto">
                Plan v{entry.planVersion}
              </Badge>
            </p>
            <p className={cn(entry.superseded && "line-through")}>{entry.summary}</p>
            {entry.detail && <p className="text-xs text-muted-foreground">{entry.detail}</p>}
          </li>
        </Fragment>
      ))}
    </ol>
  );
}
