import { createStore } from "zustand/vanilla";

export type ChatPanel = "inbox" | "chat";
export type InboxFilter = "all" | "pending";

export type ChatUiState = {
  activePanel: ChatPanel;
  inboxFilter: InboxFilter;
};

export type ChatUiActions = {
  showPanel: (panel: ChatPanel) => void;
  setInboxFilter: (filter: InboxFilter) => void;
};

export type ChatUiStore = ChatUiState & ChatUiActions;

const initialState: ChatUiState = {
  activePanel: "chat",
  inboxFilter: "all",
};

export function createChatUiStore(state: Partial<ChatUiState> = {}) {
  return createStore<ChatUiStore>()((set) => ({
    ...initialState,
    ...state,
    showPanel: (activePanel) => set({ activePanel }),
    setInboxFilter: (inboxFilter) => set({ inboxFilter }),
  }));
}
