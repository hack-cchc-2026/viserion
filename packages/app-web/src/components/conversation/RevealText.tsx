"use client";

import { useEffect, useState } from "react";

const REVEAL_MS = 1000;
const TICK_MS = 30;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function RevealText({ text, active }: { text: string | null; active: boolean }) {
  const words = text ? text.split(/(\s+)/) : [];
  const [shown, setShown] = useState(() => (active && !prefersReducedMotion() ? 0 : words.length));
  const total = words.length;

  useEffect(() => {
    if (shown >= total) return;
    const chunk = Math.max(1, Math.ceil((total * TICK_MS) / REVEAL_MS));
    const timer = setTimeout(() => setShown((current) => Math.min(total, current + chunk)), TICK_MS);
    return () => clearTimeout(timer);
  }, [shown, total]);

  if (shown >= total) return <>{text}</>;

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.slice(0, shown).join("")}
        <span className="opacity-0">{words.slice(shown).join("")}</span>
      </span>
    </>
  );
}
