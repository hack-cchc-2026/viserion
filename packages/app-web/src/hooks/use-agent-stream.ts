"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import { agentStreamView, streamErrorMessage, type AgentStreamMessage } from "./agent-stream-view";
import { useRefreshChat } from "./use-chat-mutations";
import { API_ROUTES } from "@/lib/api/routes";
import { useSessionViewer } from "@/lib/auth/session-context";

/**
 * Respuesta progresiva del agente (add-live-multiuser-chat 5.1). `useChat` solo sostiene el turno en curso:
 * al terminar, la conversación se vuelve a leer del servidor (fuente de verdad) y el turno se descarta.
 */
export function useAgentStream() {
  const { actorId } = useSessionViewer();
  const refresh = useRefreshChat();
  // Mantiene visible el texto transmitido hasta que la conversación del servidor ya trae la respuesta.
  const [refreshing, setRefreshing] = useState(false);
  const chat = useChat<AgentStreamMessage>({
    id: `leadway-chat-${actorId}`,
    transport: new DefaultChatTransport({
      api: API_ROUTES.conversationStream,
      credentials: "same-origin",
      // El servidor reconstruye el historial desde SQLite: solo viaja el texto nuevo.
      prepareSendMessagesRequest: ({ messages }) => ({ body: { text: agentStreamView(messages).userText ?? "" } }),
    }),
    // Fuera de un turno activo el hook no muestra nada; el siguiente envío descarta el turno anterior.
    onFinish: async () => {
      setRefreshing(true);
      try {
        await refresh();
      } finally {
        setRefreshing(false);
      }
    },
  });

  const active = chat.status === "submitted" || chat.status === "streaming" || (refreshing && !chat.error);
  return {
    active,
    streaming: chat.status === "submitted" || chat.status === "streaming",
    view: active ? agentStreamView(chat.messages) : null,
    error: streamErrorMessage(chat.error),
    send: (text: string) => {
      chat.clearError();
      chat.setMessages([]);
      return chat.sendMessage({ text });
    },
    clearError: chat.clearError,
  };
}
