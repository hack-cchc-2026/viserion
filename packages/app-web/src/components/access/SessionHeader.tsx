import Image from "next/image";
import type { ReactNode } from "react";

type SessionHeaderProps = {
  personName: string;
  roleLabel: string;
  workName: string;
  actions?: ReactNode;
};

export function SessionHeader({ personName, roleLabel, workName, actions }: SessionHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
      <div className="flex shrink-0 items-center gap-2">
        <Image src="/marca/leadway-isotipo-light-v1.svg" alt="" width={24} height={24} priority className="dark:hidden" />
        <Image src="/marca/leadway-isotipo-dark-v1.svg" alt="" width={24} height={24} priority className="hidden dark:block" />
        <span className="font-display text-lg font-extrabold tracking-tight">Leadway</span>
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <div className="min-w-0 text-right">
          <p className="text-sm font-semibold">{personName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {roleLabel} · {workName}
          </p>
        </div>
        {actions}
      </div>
    </header>
  );
}
