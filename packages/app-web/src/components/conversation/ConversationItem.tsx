import { Badge } from "@/components/ui/badge";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { cn } from "@/lib/utils";

type ConversationItemProps = {
  name: string;
  roleLabel: string;
  time?: string;
  unread?: number;
  active?: boolean;
  onSelect?: () => void;
};

export function ConversationItem({ name, roleLabel, time, unread = 0, active = false, onSelect }: ConversationItemProps) {
  return (
    <Item asChild className={cn("relative h-auto", active && "bg-superficie")}>
      <button type="button" onClick={onSelect} aria-current={active ? "true" : undefined}>
        <ItemContent className="min-w-0 text-left">
          <ItemTitle className={cn(active && "font-semibold")}>{name}</ItemTitle>
          <ItemDescription className="truncate">{roleLabel}</ItemDescription>
        </ItemContent>
        <ItemActions className="flex-col items-end gap-1">
          {time && <time className="lw-tabular text-xs text-muted-foreground">{time}</time>}
          {unread > 0 && (
            <Badge>
              {unread}
              <span className="sr-only"> {unread === 1 ? "mensaje nuevo" : "mensajes nuevos"}</span>
            </Badge>
          )}
        </ItemActions>
      </button>
    </Item>
  );
}
