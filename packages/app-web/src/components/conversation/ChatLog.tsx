"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ChatLogProps = {
  label: string;
  children: ReactNode;
};

export function ChatLog({ label, children }: ChatLogProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const scrollToEnd = () => element.scrollTo({ top: element.scrollHeight });
    scrollToEnd();
    const observer = new MutationObserver(scrollToEnd);
    observer.observe(element, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      role="log"
      aria-live="polite"
      aria-label={label}
      className="relative min-h-0 flex-1 overflow-y-auto bg-muted px-4 py-5"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">{children}</div>
    </div>
  );
}
