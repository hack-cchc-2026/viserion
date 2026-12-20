import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AccountMenu } from "@/components/access/AccountMenu";
import { ThemeToggle } from "@/components/actions/ThemeToggle";
import { WORKSITES_PATH } from "@/lib/auth/paths";
import { cn } from "@/lib/utils";

type SessionHeaderProps = {
  personName: string;
  roleLabel: string;
  workName?: string;
  actions?: ReactNode;
  mobileMenu?: ReactNode;
  compactBrand?: boolean;
};

export function SessionHeader({
  personName,
  roleLabel,
  workName,
  actions,
  mobileMenu,
  compactBrand = false,
}: SessionHeaderProps) {
  const collapsible = mobileMenu !== undefined;

  return (
    <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-12">
      <Link
        href={WORKSITES_PATH}
        aria-label="Leadway: ir a la obra"
        title="Ir a la obra"
        className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Image src="/marca/leadway-isotipo-light-v1.svg" alt="" width={28} height={28} priority className="dark:hidden" />
        <Image src="/marca/leadway-isotipo-dark-v1.svg" alt="" width={28} height={28} priority className="hidden dark:block" />
        <span
          className={cn(
            "font-display text-lg font-extrabold tracking-tight",
            compactBrand && !collapsible && "sr-only sm:not-sr-only",
          )}
        >
          Leadway
        </span>
      </Link>
      {collapsible && (
        <>
          <p className="line-clamp-2 min-w-0 flex-1 text-center text-sm leading-tight font-semibold text-texto/75 sm:hidden">{workName}</p>
          <div className="sm:hidden">
            <AccountMenu personName={personName} roleLabel={roleLabel}>
              {mobileMenu}
            </AccountMenu>
          </div>
        </>
      )}
      <div className={cn("flex min-w-0 items-center gap-2", collapsible && "hidden sm:flex")}>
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
