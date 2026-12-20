"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ChatMessage } from "./ChatMessage";
import type { AgentWorkingMode } from "./agent-working-mode";

const STEP_INTERVAL_MS = 2200;

const STEPS_BY_MODE: Record<AgentWorkingMode, readonly string[]> = {
  review: [
    "Revisando órdenes de compra y stock...",
    "Consultando proveedor e interpretando entregas...",
    "Evaluando cobertura por bloque horario...",
    "Buscando frentes alternativos elegibles...",
  ],
  message: [
    "Analizando tu mensaje...",
    "Ejecutando herramientas del agente...",
    "Validando reglas y preparando respuesta...",
  ],
  decision: [
    "Verificando permisos y vigencia...",
    "Registrando decisión en la obra...",
  ],
};

const SUBTITLE_BY_MODE: Record<AgentWorkingMode, string> = {
  review: "Ejecutando herramientas de revisión preventiva",
  message: "Procesando con herramientas acotadas",
  decision: "Aplicando compuertas de validación",
};

type AgentWorkingMessageProps = {
  mode: AgentWorkingMode;
};

export const AgentWorkingMessage = ({ mode }: AgentWorkingMessageProps) => {
  const steps = STEPS_BY_MODE[mode];
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStepIndex((current) => (current + 1) % steps.length);
    }, STEP_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [steps.length]);

  const currentStep = steps[stepIndex % steps.length] ?? steps[0];

  return (
    <ChatMessage kind="agent" author="Leadway" time="Trabajando">
      <div role="status" aria-live="polite" className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2 text-texto">
          <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin text-acento" />
          <span className="font-medium">{currentStep}</span>
          <span aria-hidden="true" className="ml-0.5 inline-flex items-center gap-1">
            <span className="size-1.5 animate-bounce rounded-full bg-acento" />
            <span className="size-1.5 animate-bounce rounded-full bg-acento delay-150" />
            <span className="size-1.5 animate-bounce rounded-full bg-acento delay-300" />
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{SUBTITLE_BY_MODE[mode]}</p>
      </div>
    </ChatMessage>
  );
};
