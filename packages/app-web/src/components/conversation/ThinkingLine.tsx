export function ThinkingLine({ text, detail }: { text: string; detail?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-0.5">
      <p className="flex items-center gap-2.5 text-muted-foreground">
        <span aria-hidden className="size-2.5 shrink-0 animate-pulse rounded-full bg-texto" />
        <span className="animate-pulse">{text}</span>
      </p>
      {detail && <p className="pl-5 text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}
