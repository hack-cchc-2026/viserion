"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBriefing } from "@/hooks/use-briefing";
import { useSessionViewer } from "@/lib/auth/session-context";
import { AgentBriefing } from "./AgentBriefing";
import { partidasChanged } from "./briefing-view";

// present-site-manager-briefing 4.1 (design.md, decisiones 5 y 8): apartados Leadway y Partidas.
// Leadway ocupa la pantalla al entrar; Partidas conserva el tablero actual. La marca de Partidas
// aparece si el estado de las partidas cambió desde la última vez que se abrió en este navegador.

type View = "leadway" | "partidas";

const storageKey = (workId: string, actorId: string) => `leadway:partidas-vistas:${workId}:${actorId}`;
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

export function WorksiteViews({ partidas }: { partidas: ReactNode }) {
  const { actorId, workId } = useSessionViewer();
  const [view, setView] = useState<View>("leadway");
  const [seenNow, setSeenNow] = useState<string | null>(null);
  const version = useBriefing().data?.workItemsVersion ?? null;
  const key = storageKey(workId, actorId);
  const seenStored = useSyncExternalStore(subscribe, () => window.localStorage.getItem(key), () => null);
  const seen = seenNow ?? seenStored;
  // Sin registro previo no hay marca: la primera visita no tiene con qué comparar.
  const changed = partidasChanged(version, seen, view === "partidas");

  // Registra lo visto al entrar a Partidas y al salir de ella (pudo cambiar mientras estaba abierta).
  const markSeen = () => {
    if (version === null) return;
    window.localStorage.setItem(key, version);
    setSeenNow(version);
  };
  const changeView = (next: View) => {
    if (next === "partidas" || view === "partidas") markSeen();
    setView(next);
  };

  // Primera visita en este navegador: guarda la versión actual como punto de partida (sistema externo).
  // Se lee el almacenamiento aquí y no la instantánea: durante la hidratación esta vale null.
  useEffect(() => {
    if (version !== null && window.localStorage.getItem(key) === null) window.localStorage.setItem(key, version);
  }, [version, key]);

  return (
    <Tabs value={view} onValueChange={(value) => changeView(value as View)} className="mt-6 flex-1 gap-0">
      <TabsList className="h-11 self-center">
        <TabsTrigger value="leadway" className="px-4">
          Leadway
        </TabsTrigger>
        <TabsTrigger value="partidas" className="relative px-4">
          Partidas
          {changed && (
            <>
              <span aria-hidden className="agente-latido absolute top-1.5 right-1.5 size-2 rounded-full bg-acento text-acento" />
              <span className="sr-only"> (con cambios)</span>
            </>
          )}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="leadway" className="flex flex-col justify-center">
        <AgentBriefing onShowPartidas={() => changeView("partidas")} />
      </TabsContent>
      <TabsContent value="partidas">{partidas}</TabsContent>
    </Tabs>
  );
}
