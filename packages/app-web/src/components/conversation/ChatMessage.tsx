import { Bot } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type MessageKind = "agent" | "person" | "self";

type ChatMessageProps = {
  kind: MessageKind;
  author?: string;
  roleLabel?: string;
  time?: string;
  children?: ReactNode;
  attachments?: ReactNode;
};

const bubbleByKind: Record<MessageKind, string> = {
  agent: "bg-muted",
  person: "border border-texto/15 bg-background",
  self: "bg-primary text-primary-foreground",
};

export function ChatMessage({ kind, author, roleLabel, time, children, attachments }: ChatMessageProps) {
  const isSelf = kind === "self";
  const showMeta = !isSelf && (author || time);

  return (
    <article className={cn("flex flex-col gap-1.5", isSelf ? "items-end" : "items-start")}>
      {showMeta && (
        <p className="flex items-center gap-1.5 text-xs">
          {kind === "agent" && <Bot aria-hidden className="size-3.5 text-acento" />}
          <span className="font-semibold">
            {author}
            {roleLabel && ` · ${roleLabel}`}
          </span>
          {time && <time className="lw-tabular text-muted-foreground">{time}</time>}
        </p>
      )}
      {children && (
        <div className={cn("max-w-5/6 rounded-2xl lg:max-w-xl px-3.5 py-2.5 text-sm leading-relaxed", bubbleByKind[kind])}>
          {children}
        </div>
      )}
      {attachments && <div className="flex w-full flex-col gap-3">{attachments}</div>}
    </article>
  );
}

export function DateDivider({ children }: { children: ReactNode }) {
  return <p className="text-center text-xs text-muted-foreground">{children}</p>;
}
