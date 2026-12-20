import type { ReactNode } from "react";
import { LeadwayHeader } from "@/components/LeadwayHeader";
import { signOut } from "../iniciar-sesion/actions";

export default function WorksitesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-fondo text-texto">
      <LeadwayHeader>
        <form action={signOut}>
          <button type="submit" className="min-h-12 rounded-full border border-texto/15 px-4 text-sm font-medium hover:bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lw-teal">
            Cerrar sesión
          </button>
        </form>
      </LeadwayHeader>
      {children}
    </div>
  );
}
