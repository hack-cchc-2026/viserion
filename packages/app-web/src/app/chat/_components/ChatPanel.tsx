"use client";

import { Fragment } from "react";
import { ConversationEntryView } from "./ConversationEntryView";
import { ChatLog } from "@/components/conversation/ChatLog";
import { DateDivider } from "@/components/conversation/ChatMessage";
import { MessageComposer } from "@/components/conversation/MessageComposer";
import { Notice } from "@/components/status/Notice";
import { useProposalDecision, useSendMessage } from "@/hooks/use-chat-mutations";
import type { Conversation } from "@/lib/contracts/conversation.schemas";
import { fullDay, localDateOf } from "@/lib/format/dates";
import { useSessionViewer } from "@/lib/auth/session-context";

export function ChatPanel({ conversation }: { conversation: Conversation }) {
  const sendMessage = useSendMessage();
  const decision = useProposalDecision();
  const canAct = useSessionViewer().role === "site_manager";
  const paused = conversation.agentPaused;
  const error = decision.error ?? sendMessage.error;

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
                onDecide={(proposalId, input) => {
                  sendMessage.reset();
                  decision.mutate({ proposalId, decision: input });
                }}
              />
            </Fragment>
          );
        })}
      </ChatLog>
      {error && (
        <div className="px-4 pb-2">
          <div className="mx-auto max-w-3xl">
            <Notice tone="error">{error.message}</Notice>
          </div>
        </div>
      )}
      <MessageComposer
        placeholder={paused ? "El agente está en pausa" : "Escribe a Leadway"}
        disabled={paused || sendMessage.isPending}
        onSend={(text) => {
          decision.reset();
          return sendMessage.mutateAsync(text);
        }}
      />
    </>
  );
}
