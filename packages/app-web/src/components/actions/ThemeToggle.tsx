"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { THEME_STORAGE_KEY } from "@/lib/theme";

function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const isDark = () => document.documentElement.classList.contains("dark");

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    } catch {
      return;
    }
  }

  const label = dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
  const Icon = dark ? Sun : Moon;

  return (
    <Button type="button" variant="outline" size="icon" onClick={toggle} aria-label={label} title={label} className="ml-auto size-11 rounded-full">
      <Icon aria-hidden />
    </Button>
  );
}
