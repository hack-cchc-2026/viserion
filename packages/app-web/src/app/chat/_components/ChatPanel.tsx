"use client";

import { Fragment } from "react";
import { ConversationEntryView } from "./ConversationEntryView";
import { AgentWorkingMessage } from "@/components/conversation/AgentWorkingMessage";
import { ChatLog } from "@/components/conversation/ChatLog";
import { ChatMessage, DateDivider } from "@/components/conversation/ChatMessage";
import { MessageComposer } from "@/components/conversation/MessageComposer";
import { Notice } from "@/components/status/Notice";
import { useProposalDecision, useSendMessage } from "@/hooks/use-chat-mutations";
import { AGENT_AUTHOR_ID, type Conversation, type ConversationEntry } from "@/lib/contracts/conversation.schemas";
import { fullDay, localDateOf } from "@/lib/format/dates";
import { useSessionViewer } from "@/lib/auth/session-context";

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
  const canAct = useSessionViewer().role === "site_manager";
  const paused = conversation.agentPaused;
  const error = decision.error ?? sendMessage.error;
  const workingMode = sendMessage.isPending
    ? "message"
    : reviewing
      ? "review"
      : decision.isPending
        ? "decision"
        : null;
  const pendingUserText = sendMessage.isPending ? sendMessage.variables : null;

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
                onDecide={(proposalId, input) => {
                  sendMessage.reset();
                  decision.mutate({ proposalId, decision: input });
                }}
              />
            </Fragment>
          );
        })}
        {pendingUserText && <ChatMessage kind="self">{pendingUserText}</ChatMessage>}
        {workingMode && <AgentWorkingMessage key={workingMode} mode={workingMode} />}
      </ChatLog>
      {error && (
        <div className="px-4 pb-2">
          <div className="mx-auto max-w-3xl">
            <Notice tone="error">{error.message}</Notice>
          </div>
        </div>
      )}
      <MessageComposer
        placeholder={
          paused
            ? "El agente está en pausa"
            : workingMode
              ? "Leadway está trabajando..."
              : "Escribe a Leadway"
        }
        disabled={paused || Boolean(workingMode)}
        onSend={(text) => {
          decision.reset();
          return sendMessage.mutateAsync(text);
        }}
      />
    </>
  );
}
