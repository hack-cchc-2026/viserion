import { Bot } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type MessageKind = "agent" | "person" | "self";

type ChatMessageProps = {
  kind: MessageKind;
  author?: string;
  roleLabel?: string;
  time?: string;
  continued?: boolean;
  children?: ReactNode;
  attachments?: ReactNode;
};

const bubbleByKind: Record<MessageKind, string> = {
  agent: "border border-border bg-fondo",
  person: "border border-border bg-fondo",
  self: "bg-primary text-primary-foreground",
};

const bubbleBase = "max-w-full rounded-2xl px-4 py-2.5 text-base leading-relaxed lg:max-w-xl lg:text-sm";

export function ChatMessage({ kind, author, roleLabel, time, continued = false, children, attachments }: ChatMessageProps) {
  if (kind === "self") {
    return (
      <article className={cn("flex flex-col items-end gap-1.5", continued && "-mt-2")}>
        {children && <div className={cn(bubbleBase, "max-w-5/6", bubbleByKind.self)}>{children}</div>}
        {attachments && <div className="flex w-full flex-col gap-3">{attachments}</div>}
      </article>
    );
  }

  return (
    <article className={cn("flex gap-3", continued && "-mt-2")}>
      <div className="w-9 shrink-0">{!continued && <AuthorAvatar kind={kind} author={author} />}</div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        {!continued && (author || time) && (
          <p className="flex min-h-9 flex-wrap items-center gap-x-2">
            <span className="text-sm font-semibold">
              {author}
              {roleLabel && <span className="font-normal text-muted-foreground"> · {roleLabel}</span>}
            </span>
            {time && <time className="lw-tabular text-xs text-muted-foreground">{time}</time>}
          </p>
        )}
        {children && <div className={cn(bubbleBase, bubbleByKind[kind])}>{children}</div>}
        {attachments && <div className="flex w-full flex-col gap-3">{attachments}</div>}
      </div>
    </article>
  );
}

function AuthorAvatar({ kind, author }: { kind: MessageKind; author?: string }) {
  if (kind === "agent") {
    return (
      <span aria-hidden className="grid size-9 place-items-center rounded-full bg-acento/15 text-acento">
        <Bot className="size-5" />
      </span>
    );
  }
  return (
    <span aria-hidden className="grid size-9 place-items-center rounded-full bg-muted text-sm font-semibold text-texto/75">
      {author?.charAt(0).toUpperCase()}
    </span>
  );
}

export function DateDivider({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
      {children}
    </p>
  );
}
