"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, ChevronDown, MessageSquare, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Notice } from "@/components/status/Notice";
import { Button } from "@/components/ui/button";
import { CorrectProposalDialog } from "@/components/work-items/CorrectProposalDialog";
import { useBriefing, useLiveReview } from "@/hooks/use-briefing";
import { useProposalDecision } from "@/hooks/use-chat-mutations";
import { queryKeys } from "@/lib/api/query-keys";
import { CHAT_PATH } from "@/lib/auth/paths";
import { useSessionViewer } from "@/lib/auth/session-context";
import type { Briefing, BriefingDecision } from "@/lib/contracts/briefing.schemas";
import { cn } from "@/lib/utils";
import { AgentMascot } from "./AgentMascot";
import { AgentTools } from "./AgentTools";
import {
  badgeOf,
  moodOf,
  partidasPeekOf,
  phaseOf,
  reviewedOf,
  shouldReviewOnEntry,
  whenOf,
  type BriefingPhase,
} from "./briefing-view";

// present-site-manager-briefing 4.1: vista Leadway. Ocupa la pantalla al entrar; muestra al agente
// trabajando con sus herramientas y, al terminar, una sola decisión, lo que espera y lo que hizo solo.

const APPROVAL_REASON = "Apruebo la propuesta.";

export function AgentBriefing({ onShowPartidas }: { onShowPartidas: () => void }) {
  const briefing = useBriefing();
  const { review, start } = useLiveReview();
  const autoStarted = useRef(false);
  const data = briefing.data;

  // Revisión al entrar: solo si falta la de la revisión actual, el agente no está en pausa y el cargo puede.
  useEffect(() => {
    // Se decide una sola vez, con el primer informe: los cambios de revisión que llegan después con la
    // página abierta (respuesta del proveedor, plan nuevo) no disparan una revisión «al entrar».
    if (!data || autoStarted.current) return;
    autoStarted.current = true;
    if (shouldReviewOnEntry(data)) void start("entry");
  }, [data, start]);

  if (briefing.isPending) {
    return (
      <Hero phase="revisando" badge="Agente · preparando el informe" say="Abro la obra…">
        <AgentTools active={null} used={[]} />
      </Hero>
    );
  }
  if (briefing.isError || !data) {
    return (
      <Hero phase="falla" badge="Agente · sin informe" say="No pude cargar el informe.">
        <Button type="button" variant="outline" className="mt-6 h-11" onClick={() => briefing.refetch()}>
          <RefreshCw aria-hidden />
          Reintentar
        </Button>
      </Hero>
    );
  }

  const phase = phaseOf(data, review);
  const working = phase === "revisando";
  const say = working ? (review.current?.text ?? "Estoy revisando la obra…") : review.error ? "No pude terminar la revisión." : data.say;
  const detail = working ? "Trabajo solo. No cambio el plan sin tu aprobación." : review.error ?? data.detail;
  const reviewed = reviewedOf(data);
  const canRetry = data.canReview && data.status !== "pausado" && !working;
  // La tarjeta ya dice que decide terreno: no se repite como espera.
  const waiting = data.decision ? data.waiting.filter((item) => item.kind !== "terreno") : data.waiting;

  return (
    <Hero phase={phase} badge={badgeOf(phase)} say={say} detail={detail}>
      <AgentTools active={working ? review.activeGroup : null} used={working ? review.usedGroups : data.toolsUsed} />

      {!working && (
        <div className="agente-aparece mt-7 flex w-full max-w-md flex-col items-center">
          {data.decision && <DecisionCard decision={data.decision} paused={data.status === "pausado"} />}

          {waiting.length > 0 && (
            <ul className="mt-5 grid gap-1">
              {waiting.map((item) => (
                <li key={item.text} className="flex min-h-7 items-center justify-center gap-2 text-sm text-texto/75">
                  <span aria-hidden className="agente-latido size-2 rounded-full bg-estado-alerta text-estado-alerta" />
                  {item.text}
                </li>
              ))}
            </ul>
          )}

          {data.done.length > 0 && <DoneList done={data.done} />}

          {(reviewed || canRetry) && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 text-sm text-texto/75">
              {reviewed && <span>{reviewed}</span>}
              {canRetry && (
                <Button type="button" variant="ghost" className="h-11" onClick={() => void start("manual")}>
                  <RefreshCw aria-hidden />
                  Revisar de nuevo
                </Button>
              )}
            </div>
          )}
          {data.status === "pausado" && (
            <div className="mt-4 w-full">
              <Notice tone="info">El agente está en pausa. Solo administración lo reanuda.</Notice>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onShowPartidas}
        className="mt-7 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm text-texto/75 transition-colors outline-none hover:bg-superficie hover:text-texto focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {data.shortageCount > 0 && <span aria-hidden className="size-2 rounded-xs bg-estado-critico" />}
        {partidasPeekOf(data)}
        <ArrowRight aria-hidden className="size-4" />
      </button>
    </Hero>
  );
}

function Hero({
  phase,
  badge,
  say,
  detail,
  children,
}: {
  phase: BriefingPhase;
  badge: string;
  say: string;
  detail?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby="leadway-dice" className="flex flex-col items-center py-6 text-center">
      <AgentMascot mood={moodOf(phase)} />
      <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-superficie py-1 pr-3 pl-2.5 text-xs font-semibold text-texto/75">
        <span
          aria-hidden
          className={cn(
            "size-2 rounded-full",
            phase === "revisando" && "agente-latido bg-acento text-acento",
            phase === "espera_decision" && "bg-estado-alerta",
            (phase === "falla" || phase === "incompleta") && "bg-estado-critico",
            phase === "pausado" && "bg-texto/40",
            (phase === "al_dia" || phase === "esperando_otros") && "bg-acento",
          )}
        />
        {badge}
      </p>
      {/* Un solo anuncio para lectores de pantalla: el paso actual o el resultado. */}
      <div aria-live="polite">
        <h2 id="leadway-dice" className="mt-3 max-w-md font-display text-2xl font-bold tracking-tight text-balance">
          {say}
        </h2>
        {detail && <p className="mx-auto mt-2 max-w-md text-pretty text-texto/75">{detail}</p>}
      </div>
      {children}
    </section>
  );
}

function DecisionCard({ decision, paused }: { decision: BriefingDecision; paused: boolean }) {
  const { actorId } = useSessionViewer();
  const queryClient = useQueryClient();
  const decide = useProposalDecision();
  const settle = { onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.briefing(actorId) }) };

  return (
    <div className="w-full rounded-3xl bg-superficie p-5 text-left">
      <p className="flex items-center justify-center gap-3.5 font-display text-lg font-bold">
        {decision.fromFront && <span className="font-semibold text-texto/75 line-through decoration-1">{decision.fromFront}</span>}
        {decision.fromFront && <ArrowRight aria-label="a" className="size-5 text-acento" />}
        <span>{decision.toFront}</span>
      </p>
      <p className="mt-1.5 text-center text-sm text-texto/75">
        {decision.workItemName} · {whenOf(decision)}
      </p>
      {decision.canAct ? (
        <div className="mt-4 flex gap-2">
          <Button
            type="button"
            className="h-11 flex-1"
            disabled={decide.isPending}
            onClick={() => decide.mutate({ proposalId: decision.proposalId, decision: { action: "aprobar", reason: APPROVAL_REASON } }, settle)}
          >
            <Check aria-hidden />
            Aprobar
          </Button>
          <CorrectProposalDialog
            frontName={decision.toFront}
            disabled={decide.isPending}
            onCorrect={(reason) =>
              decide.mutate({ proposalId: decision.proposalId, decision: { action: "corregir", frontId: decision.toFrontId, reason } }, settle)
            }
          />
          <Button asChild variant="ghost" size="icon" className="size-11" aria-label="Preguntar en el chat" title="Preguntar en el chat">
            <Link href={CHAT_PATH}>
              <MessageSquare aria-hidden />
            </Link>
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-center text-sm text-texto/75">
          {paused ? "No se puede decidir mientras el agente está en pausa." : "La decide el jefe de terreno."}
        </p>
      )}
      {decision.canAct && <p className="mt-3 text-center text-xs text-texto/75">Nada cambia en el plan hasta que apruebes y el subcontratista confirme.</p>}
      {decide.isError && (
        <div className="mt-3">
          <Notice tone="error">{decide.error.message}</Notice>
        </div>
      )}
    </div>
  );
}

function DoneList({ done }: { done: Briefing["done"] }) {
  return (
    <details className="group mt-3 w-full">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1.5 rounded-xl text-sm text-texto/75 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        Hice {done.length} {done.length === 1 ? "cosa" : "cosas"} por mi cuenta
        <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
      </summary>
      <ul className="mt-1 grid gap-2.5 text-left">
        {done.map((item) => (
          <li key={item.id} className="flex gap-2.5 text-sm">
            <Check aria-hidden className={cn("mt-0.5 size-4 shrink-0", item.delivery === "fallido" ? "text-estado-critico" : "text-acento")} />
            <span>
              {item.text}
              {item.detail && <span className="text-texto/75"> · {item.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
