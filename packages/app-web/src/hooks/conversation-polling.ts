import type { Conversation } from "@/lib/contracts/conversation.schemas";

export const CONVERSATION_POLL_MS = 3000;

/**
 * add-live-multiuser-chat 4.1 (design.md decisión 7): el chat interno se vuelve a consultar solo mientras
 * espera a otra persona: la respuesta del proveedor por WhatsApp, la conformidad del subcontratista o
 * una solicitud de conformidad pendiente.
 */
export function shouldPollConversation(conversation: Conversation | undefined): boolean {
  if (!conversation) return false;
  if (conversation.awaitingSupplierReply) return true;
  return conversation.entries.some(
    (entry) =>
      (entry.kind === "proposal" && entry.proposal.status === "espera_conformidad") ||
      (entry.kind === "conformity_request" && entry.status === "pendiente"),
  );
}
