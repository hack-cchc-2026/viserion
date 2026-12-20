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
  entering?: boolean;
  children?: ReactNode;
  attachments?: ReactNode;
};

const enterAnimation = "animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none";

export function ChatMessage({
  kind,
  author,
  roleLabel,
  time,
  continued = false,
  entering = false,
  children,
  attachments,
}: ChatMessageProps) {
  if (kind === "self") {
    return (
      <article className={cn("flex flex-col items-end gap-1.5", continued && "-mt-3", entering && enterAnimation)}>
        {children && (
          <div className="max-w-4/5 rounded-3xl bg-muted px-5 py-2.5 text-base leading-7 text-balance break-words lg:max-w-xl">{children}</div>
        )}
        {attachments && <div className="flex w-full flex-col gap-3">{attachments}</div>}
      </article>
    );
  }

  const isAgent = kind === "agent";

  return (
    <article className={cn("flex gap-3", continued && "-mt-3", entering && enterAnimation)}>
      <div className="w-8 shrink-0">{!continued && <AuthorAvatar kind={kind} author={author} />}</div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        {!continued && (author || time) && (
          <p className="flex min-h-8 flex-wrap items-center gap-x-2">
            <span className="text-sm font-semibold">
              {author}
              {roleLabel && <span className="font-normal text-muted-foreground"> · {roleLabel}</span>}
            </span>
            {time && <time className="lw-tabular text-xs text-muted-foreground">{time}</time>}
          </p>
        )}
        {children && (
          <div
            className={cn(
              "max-w-full text-base leading-7 break-words text-pretty",
              !isAgent && "rounded-3xl rounded-tl-md border border-border px-4 py-2.5 lg:max-w-xl",
            )}
          >
            {children}
          </div>
        )}
        {attachments && <div className="mt-2 flex w-full flex-col gap-3">{attachments}</div>}
      </div>
    </article>
  );
}

function AuthorAvatar({ kind, author }: { kind: MessageKind; author?: string }) {
  if (kind === "agent") {
    return (
      <span aria-hidden className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
        <Bot className="size-4.5" />
      </span>
    );
  }
  return (
    <span aria-hidden className="grid size-8 place-items-center rounded-full bg-muted text-sm font-semibold text-texto/75">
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
