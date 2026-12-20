"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { createChatUiStore, type ChatUiStore } from "./chat-ui-store";

type ChatUiStoreApi = ReturnType<typeof createChatUiStore>;

const ChatUiStoreContext = createContext<ChatUiStoreApi | null>(null);

export function ChatUiStoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createChatUiStore);
  return <ChatUiStoreContext.Provider value={store}>{children}</ChatUiStoreContext.Provider>;
}

export function useChatUiStore<T>(selector: (store: ChatUiStore) => T): T {
  const store = useContext(ChatUiStoreContext);
  if (!store) throw new Error("useChatUiStore must be used inside ChatUiStoreProvider");
  return useStore(store, selector);
}
