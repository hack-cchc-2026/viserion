"use client";

import { Hammer, HardHat, Layers, LoaderCircle, PaintRoller, ShieldCheck, ShoppingCart, Warehouse, type LucideIcon } from "lucide-react";
import { useState } from "react";
import type { QuickLoginAccount } from "@/lib/auth/demo-login";

const ROLE_ICON: Record<QuickLoginAccount["role"], LucideIcon> = {
  admin: ShieldCheck,
  site_manager: HardHat,
  warehouse: Warehouse,
  procurement: ShoppingCart,
  subcontractor: Hammer,
};

const SPECIALTY_ICON: [RegExp, LucideIcon][] = [
  [/pintura/i, PaintRoller],
  [/tabique/i, Layers],
];

function iconFor(option: QuickLoginAccount) {
  return SPECIALTY_ICON.find(([pattern]) => pattern.test(option.roleLabel))?.[1] ?? ROLE_ICON[option.role];
}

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
          const Icon = loading ? LoaderCircle : iconFor(option);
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
                  className="flex h-full min-h-14 w-full items-center gap-3 rounded-lg border border-texto/20 bg-fondo px-3 py-2 text-left transition-colors outline-none hover:border-lw-teal hover:bg-superficie focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
                >
                  <Icon className={`size-6 shrink-0 text-lw-teal ${loading ? "motion-safe:animate-spin" : ""}`} aria-hidden />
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
