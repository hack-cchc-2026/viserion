"use client";

import { LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { useThemeToggle } from "@/components/actions/ThemeToggle";
import { useSignOut } from "@/components/access/SignOutButton";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const accountMenuItemClass = "min-h-11 gap-3 px-3 text-base";

type AccountMenuProps = {
  personName: string;
  roleLabel: string;
  children?: ReactNode;
};

export function AccountMenu({ personName, roleLabel, children }: AccountMenuProps) {
  const theme = useThemeToggle();
  const signOut = useSignOut();
  const label = `Menú de ${personName}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={label}
          title={label}
          className="size-11 shrink-0 rounded-full bg-acento/15 font-display text-lg font-bold text-acento hover:bg-acento/25"
        >
          {personName.charAt(0).toUpperCase()}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="px-3 py-2">
          <p className="truncate text-base font-semibold text-texto">{personName}</p>
          <p className="truncate text-sm font-normal text-muted-foreground">{roleLabel}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {children}
        <DropdownMenuItem className={accountMenuItemClass} onSelect={theme.toggle}>
          <theme.Icon aria-hidden />
          {theme.label}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className={accountMenuItemClass} disabled={signOut.pending} onSelect={signOut.run}>
          <LogOut aria-hidden />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
