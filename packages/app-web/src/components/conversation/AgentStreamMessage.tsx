"use client";

import { Loader2 } from "lucide-react";
import { ChatMessage } from "./ChatMessage";
import type { AgentStreamView } from "@/hooks/agent-stream-view";

/** Respuesta del agente mientras se genera: pasos en lenguaje de obra y el texto que va llegando. */
export function AgentStreamMessage({ view }: { view: AgentStreamView }) {
  const currentStep = view.steps.at(-1) ?? "Leyendo tu mensaje";
  return (
    <ChatMessage kind="agent" author="Leadway" time="Escribiendo">
      <div className="flex flex-col gap-1.5">
        <p role="status" aria-live="polite" className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin text-acento" />
          <span>{view.agentText ? "Escribiendo la respuesta" : currentStep}</span>
        </p>
        {view.agentText && <p className="whitespace-pre-wrap text-texto">{view.agentText}</p>}
      </div>
    </ChatMessage>
  );
}
