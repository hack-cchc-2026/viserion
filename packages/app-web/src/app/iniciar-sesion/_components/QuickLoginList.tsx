"use client";

import { Hammer, HardHat, LoaderCircle, ShieldCheck, ShoppingCart, Warehouse, type LucideIcon } from "lucide-react";
import { useState } from "react";
import type { QuickLoginAccount } from "@/lib/auth/demo-login";

const ROLE_ICON: Record<QuickLoginAccount["role"], LucideIcon> = {
  admin: ShieldCheck,
  site_manager: HardHat,
  warehouse: Warehouse,
  procurement: ShoppingCart,
  subcontractor: Hammer,
};

type QuickLoginListProps = {
  options: QuickLoginAccount[];
  submit: (form: FormData) => void;
  pending: boolean;
};

export function QuickLoginList({ options, submit, pending }: QuickLoginListProps) {
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <section aria-labelledby="quick-login-title" className="flex flex-col gap-3">
      <h2 id="quick-login-title" className="text-sm font-semibold">
        Entra con un cargo de la demo
      </h2>
      <ul className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const loading = pending && chosen === option.email;
          const Icon = loading ? LoaderCircle : ROLE_ICON[option.role];
          return (
            <li key={option.email}>
              <form action={submit} onSubmit={() => setChosen(option.email)} className="h-full">
                <input type="hidden" name="email" value={option.email} />
                <input type="hidden" name="password" value={option.password} />
                <button
                  type="submit"
                  disabled={pending}
                  title={`${option.personaName} · ${option.organization}`}
                  aria-label={`Entrar como ${option.roleLabel}: ${option.personaName}, ${option.organization}`}
                  className="flex h-full min-h-14 w-full items-center gap-2.5 rounded-md border border-texto/15 bg-superficie px-2.5 py-2 text-left transition-colors outline-none hover:border-lw-teal/60 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-lw-teal/15 text-lw-teal">
                    <Icon className={`size-4 ${loading ? "motion-safe:animate-spin" : ""}`} aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm leading-tight font-semibold hyphens-auto wrap-break-word">{option.roleLabel}</span>
                    <span className="text-xs leading-4 text-texto/75">{option.personaName}</span>
                  </span>
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
