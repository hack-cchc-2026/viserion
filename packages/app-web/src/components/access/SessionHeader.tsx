import Image from "next/image";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/actions/ThemeToggle";

type SessionHeaderProps = {
  personName: string;
  roleLabel: string;
  workName?: string;
  actions?: ReactNode;
  compactBrand?: boolean;
};

export function SessionHeader({ personName, roleLabel, workName, actions, compactBrand = false }: SessionHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-12">
      <div className="flex shrink-0 items-center gap-2">
        <Image src="/marca/leadway-isotipo-light-v1.svg" alt="" width={28} height={28} priority className="dark:hidden" />
        <Image src="/marca/leadway-isotipo-dark-v1.svg" alt="" width={28} height={28} priority className="hidden dark:block" />
        <span className={`font-display text-lg font-extrabold tracking-tight ${compactBrand ? "sr-only sm:not-sr-only" : ""}`}>Leadway</span>
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 text-right">
          <p className="truncate text-sm font-semibold">{personName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {workName ? `${roleLabel} · ${workName}` : roleLabel}
          </p>
        </div>
        <ThemeToggle />
        {actions}
      </div>
    </header>
  );
}
