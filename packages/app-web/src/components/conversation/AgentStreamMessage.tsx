"use client";

import { ChatMessage } from "./ChatMessage";
import { ThinkingLine } from "./ThinkingLine";
import type { AgentStreamView } from "@/hooks/agent-stream-view";

export function AgentStreamMessage({ view, streaming }: { view: AgentStreamView; streaming: boolean }) {
  const lastStep = view.steps.at(-1);
  const status = !streaming ? "Escribiendo la respuesta" : (lastStep ?? (view.agentText ? "Pensando" : "Leyendo tu mensaje"));

  return (
    <ChatMessage kind="agent" author="Leadway" time="Trabajando" entering>
      <ThinkingLine text={status} />
    </ChatMessage>
  );
}
