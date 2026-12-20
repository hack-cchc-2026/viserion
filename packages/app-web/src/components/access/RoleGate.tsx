import type { ReactNode } from "react";
import type { CanonicalRole } from "@reagenda/db/contracts";
import { AccessDenied } from "./AccessDenied";
import { requireSession } from "@/lib/auth/guards";
import { SessionProvider } from "@/lib/auth/session-context";

type RoleGateProps = {
  roles: readonly CanonicalRole[];
  children: ReactNode;
};

export async function RoleGate({ roles, children }: RoleGateProps) {
  const { actorId, role, workId, personaName, roleLabel } = await requireSession();

  if (!roles.includes(role)) {
    return (
      <main className="flex min-h-dvh flex-1 items-center justify-center bg-fondo text-texto">
        <AccessDenied homeHref="/obras" homeLabel="Volver a obras" />
      </main>
    );
  }

  return <SessionProvider viewer={{ actorId, role, workId, personaName, roleLabel }}>{children}</SessionProvider>;
}
