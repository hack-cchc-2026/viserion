import Image from "next/image";
import type { ReactNode } from "react";
import { ThemeToggle } from "./actions/ThemeToggle";

export function LeadwayHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-2 px-4 py-4 sm:gap-2.5 sm:px-12">
      <Image src="/marca/leadway-isotipo-light-v1.svg" alt="" width={28} height={28} priority className="dark:hidden" />
      <Image src="/marca/leadway-isotipo-dark-v1.svg" alt="" width={28} height={28} priority className="hidden dark:block" />
      <span className="font-display text-lg font-extrabold tracking-tight">Leadway</span>
      <ThemeToggle />
      {children}
    </header>
  );
}
