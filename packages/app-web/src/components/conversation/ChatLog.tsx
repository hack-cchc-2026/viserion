"use client";

import { ArrowDown } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

const END_THRESHOLD_PX = 80;

type ChatLogProps = {
  label: string;
  children: ReactNode;
};

export function ChatLog({ label, children }: ChatLogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const stickToEnd = useRef(true);
  const autoScrolling = useRef(false);
  const [atEnd, setAtEnd] = useState(true);

  useEffect(() => {
    const element = ref.current;
    const content = element?.firstElementChild;
    if (!element || !content) return;
    let settled = false;
    const followEnd = () => {
      if (!stickToEnd.current) return;
      const distance = element.scrollHeight - element.clientHeight - element.scrollTop;
      if (distance < 1) return;
      autoScrolling.current = settled;
      element.scrollTo({ top: element.scrollHeight, behavior: settled ? "smooth" : "auto" });
    };
    const finishAutoScroll = () => {
      autoScrolling.current = false;
      trackPosition();
    };
    const takeOver = () => {
      autoScrolling.current = false;
    };
    followEnd();
    const settle = requestAnimationFrame(() => {
      settled = true;
    });
    const resizeObserver = new ResizeObserver(followEnd);
    resizeObserver.observe(element);
    resizeObserver.observe(content);
    element.addEventListener("scrollend", finishAutoScroll);
    element.addEventListener("wheel", takeOver, { passive: true });
    element.addEventListener("touchmove", takeOver, { passive: true });
    element.addEventListener("keydown", takeOver);
    element.addEventListener("pointerdown", takeOver);
    return () => {
      cancelAnimationFrame(settle);
      resizeObserver.disconnect();
      element.removeEventListener("scrollend", finishAutoScroll);
      element.removeEventListener("wheel", takeOver);
      element.removeEventListener("touchmove", takeOver);
      element.removeEventListener("keydown", takeOver);
      element.removeEventListener("pointerdown", takeOver);
    };
  }, []);

  function trackPosition() {
    const element = ref.current;
    if (!element || autoScrolling.current) return;
    const nearEnd = element.scrollHeight - element.scrollTop - element.clientHeight < END_THRESHOLD_PX;
    stickToEnd.current = nearEnd;
    setAtEnd(nearEnd);
  }

  function jumpToEnd() {
    const element = ref.current;
    if (!element) return;
    stickToEnd.current = true;
    autoScrolling.current = true;
    setAtEnd(true);
    element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={ref}
        role="log"
        aria-live="polite"
        aria-label={label}
        onScroll={trackPosition}
        className="relative min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-10"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-7">{children}</div>
      </div>
      {!atEnd && (
        <Button
          type="button"
          size="icon"
          onClick={jumpToEnd}
          aria-label="Ir al último mensaje"
          title="Ir al último mensaje"
          className="absolute bottom-3 left-1/2 z-10 size-11 -translate-x-1/2 rounded-full shadow-lg"
        >
          <ArrowDown aria-hidden />
        </Button>
      )}
    </div>
  );
}
