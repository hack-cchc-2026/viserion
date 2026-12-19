"use client";

import { Inbox } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SessionHeader } from "@/components/access/SessionHeader";
import { ChatLog } from "@/components/conversation/ChatLog";
import { ChatMessage } from "@/components/conversation/ChatMessage";
import { MessageComposer } from "@/components/conversation/MessageComposer";
import { EmptyState } from "@/components/status/EmptyState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type ChatScreenProps = {
  personName: string;
  roleLabel: string;
  workName: string;
  thread: ReactNode;
};

const panelVisibility = "flex data-[state=inactive]:hidden lg:data-[state=inactive]:flex";

export function ChatScreen({ personName, roleLabel, workName, thread }: ChatScreenProps) {
  const [sent, setSent] = useState<string[]>([]);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-fondo text-texto">
      <div className="lg:border-b lg:border-border">
        <SessionHeader personName={personName} roleLabel={roleLabel} workName={workName} />
      </div>
      <Tabs defaultValue="chat" className="min-h-0 flex-1 gap-0 lg:data-horizontal:flex-row">
        <div className="border-b border-border px-4 pb-3 lg:hidden">
          <TabsList className="h-11 w-full">
            <TabsTrigger value="inbox">Bandeja</TabsTrigger>
            <TabsTrigger value="chat">Chat con Leadway</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent
          value="inbox"
          forceMount
          className={`${panelVisibility} flex-col lg:w-80 lg:flex-none lg:border-r lg:border-border`}
        >
          <h2 className="hidden px-4 pt-4 text-sm font-semibold lg:block">Bandeja</h2>
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              icon={Inbox}
              title="Tu bandeja está vacía"
              description="Aquí verás las alertas y propuestas que esperan tu decisión."
            />
          </div>
        </TabsContent>
        <TabsContent value="chat" forceMount className={`${panelVisibility} min-h-0 min-w-0 flex-col`}>
          <h2 className="sr-only">Chat con Leadway</h2>
          <ChatLog label="Conversación con Leadway">
            {thread}
            {sent.map((text, index) => (
              <ChatMessage key={index} kind="self">
                {text}
              </ChatMessage>
            ))}
          </ChatLog>
          <MessageComposer placeholder="Escribe a Leadway" onSend={(text) => setSent((current) => [...current, text])} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
