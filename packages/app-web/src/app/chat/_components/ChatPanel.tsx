"use client";

import { HardHat } from "lucide-react";
import { Fragment, useState } from "react";
import { ConversationEntryView } from "./ConversationEntryView";
import { AgentStreamMessage } from "@/components/conversation/AgentStreamMessage";
import { AgentWorkingMessage } from "@/components/conversation/AgentWorkingMessage";
import { ChatLog } from "@/components/conversation/ChatLog";
import { ChatMessage, DateDivider } from "@/components/conversation/ChatMessage";
import { MessageComposer } from "@/components/conversation/MessageComposer";
import { Notice } from "@/components/status/Notice";
import { useAgentStream } from "@/hooks/use-agent-stream";
import { useProposalDecision, useSendMessage } from "@/hooks/use-chat-mutations";
import { API_MOCKS_ENABLED } from "@/lib/api/http";
import { AGENT_AUTHOR_ID, type Conversation, type ConversationEntry } from "@/lib/contracts/conversation.schemas";
import { fullDay, localDateOf } from "@/lib/format/dates";
import { useSessionViewer } from "@/lib/auth/session-context";

const AGENT_SUGGESTIONS = [
  "¿Qué partidas tienen faltante?",
  "¿Cómo va el despacho de P-TAB?",
  "¿Qué cuadrilla puede quedar sin trabajo?",
] as const;

const GROUP_WINDOW_MS = 5 * 60 * 1000;

function authorKey(entry: ConversationEntry) {
  if (entry.kind === "message") return entry.authorId;
  if (entry.kind === "plan_updated") return null;
  return AGENT_AUTHOR_ID;
}

function continuesPrevious(previous: ConversationEntry | undefined, entry: ConversationEntry) {
  if (!previous) return false;
  const author = authorKey(entry);
  if (!author || author !== authorKey(previous)) return false;
  return Date.parse(entry.occurredAt) - Date.parse(previous.occurredAt) < GROUP_WINDOW_MS;
}

export function ChatPanel({
  conversation,
  reviewing = false,
}: {
  conversation: Conversation;
  reviewing?: boolean;
}) {
  const sendMessage = useSendMessage();
  const decision = useProposalDecision();
  const stream = useAgentStream();
  const { role } = useSessionViewer();
  const canAct = role === "site_manager";
  // add-live-multiuser-chat 5.1: administración y terreno ven la respuesta del agente mientras se escribe.
  // Los demás cargos guardan mensajes internos, y los datos de prueba no simulan la transmisión.
  const talksToAgent = role === "admin" || role === "site_manager";
  const streams = !API_MOCKS_ENABLED && talksToAgent;
  const paused = conversation.agentPaused;
  const errorText = decision.error?.message ?? sendMessage.error?.message ?? stream.error;
  const workingMode = sendMessage.isPending
    ? "message"
    : reviewing
      ? "review"
      : decision.isPending
        ? "decision"
        : null;
  const busy = Boolean(workingMode) || stream.active;
  const [knownEntryIds, setKnownEntryIds] = useState<ReadonlySet<string> | null>(null);
  const newEntries = knownEntryIds ? conversation.entries.filter((entry) => !knownEntryIds.has(entry.entryId)) : [];
  const userSaved = newEntries.some(
    (entry) => entry.kind === "message" && entry.authorId === conversation.viewerActorId,
  );
  const replySaved = !stream.streaming && newEntries.some((entry) => authorKey(entry) === AGENT_AUTHOR_ID);
  const draftUserText = sendMessage.isPending ? sendMessage.variables : (stream.view?.userText ?? null);
  const pendingUserText = userSaved ? null : draftUserText;
  const streamView = replySaved ? null : stream.view;

  return (
    <>
      <h2 className="sr-only">Chat con Leadway</h2>
      {paused && (
        <div className="px-4 pt-3">
          <div className="mx-auto max-w-3xl">
            <Notice tone="info">
              <strong>El agente está en pausa.</strong> Leadway no envía consultas, propuestas ni cambios hasta que
              administración lo reanude.
            </Notice>
          </div>
        </div>
      )}
      <ChatLog label="Conversación con Leadway">
        {conversation.entries.length === 0 && !pendingUserText && <EmptyChat workName={conversation.workName} talksToAgent={talksToAgent} />}
        {conversation.entries.map((entry, index) => {
          const day = localDateOf(entry.occurredAt);
          const previous = conversation.entries[index - 1];
          const newDay = !previous || localDateOf(previous.occurredAt) !== day;
          return (
            <Fragment key={entry.entryId}>
              {newDay && <DateDivider>{fullDay(day)}</DateDivider>}
              <ConversationEntryView
                conversation={conversation}
                entry={entry}
                canAct={canAct}
                busy={decision.isPending}
                continued={!newDay && continuesPrevious(previous, entry)}
                entering={knownEntryIds !== null && !knownEntryIds.has(entry.entryId) && authorKey(entry) === AGENT_AUTHOR_ID}
                onDecide={(proposalId, input) => {
                  sendMessage.reset();
                  stream.clearError();
                  decision.mutate({ proposalId, decision: input });
                }}
              />
            </Fragment>
          );
        })}
        {pendingUserText && (
          <ChatMessage kind="self" entering>
            {pendingUserText}
          </ChatMessage>
        )}
        {streamView && <AgentStreamMessage view={streamView} streaming={stream.streaming} />}
        {workingMode && <AgentWorkingMessage key={workingMode} mode={workingMode} />}
      </ChatLog>
      {errorText && (
        <div className="px-4 pb-2">
          <div className="mx-auto max-w-3xl">
            <Notice tone="error">{errorText}</Notice>
          </div>
        </div>
      )}
      <MessageComposer
        placeholder={
          paused
            ? "El agente está en pausa"
            : busy
              ? "Leadway está trabajando..."
              : "Escribe a Leadway"
        }
        disabled={paused || busy}
        suggestions={talksToAgent ? AGENT_SUGGESTIONS : undefined}
        onSend={(text) => {
          decision.reset();
          setKnownEntryIds(new Set(conversation.entries.map((entry) => entry.entryId)));
          if (streams) return stream.send(text);
          return sendMessage.mutateAsync(text);
        }}
      />
    </>
  );
}

function EmptyChat({ workName, talksToAgent }: { workName: string; talksToAgent: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span aria-hidden className="grid size-12 place-items-center rounded-full bg-acento/15 text-acento">
        <HardHat className="size-6" />
      </span>
      <p className="font-display text-2xl font-bold">
        {talksToAgent ? "¿En qué te ayudo con la obra?" : "Aquí te escribe Leadway"}
      </p>
      <p className="max-w-sm text-sm text-muted-foreground">
        {talksToAgent
          ? `Pregúntame por materiales, despachos o cuadrillas de ${workName}. Cada mañana reviso las partidas y te aviso si algo falta.`
          : `Cuando algo de ${workName} necesite tu respuesta, te aviso en este chat.`}
      </p>
    </div>
  );
}
