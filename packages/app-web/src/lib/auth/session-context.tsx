"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import type { CanonicalRole } from "@reagenda/db/contracts";

export type SessionViewer = {
  actorId: string;
  role: CanonicalRole;
  workId: string;
  personaName: string;
  roleLabel: string;
};

const SessionContext = createContext<SessionViewer | null>(null);

export function SessionProvider({ viewer, children }: { viewer: SessionViewer; children: ReactNode }) {
  const queryClient = useQueryClient();

  useEffect(() => {
    queryClient.removeQueries({ predicate: (query) => query.queryKey[1] !== viewer.actorId });
  }, [queryClient, viewer.actorId]);

  return <SessionContext.Provider value={viewer}>{children}</SessionContext.Provider>;
}

export function useSessionViewer(): SessionViewer {
  const viewer = useContext(SessionContext);
  if (!viewer) throw new Error("useSessionViewer must be used inside SessionProvider");
  return viewer;
}
