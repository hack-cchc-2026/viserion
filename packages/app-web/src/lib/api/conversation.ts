import { request } from "./http";
import { API_ROUTES } from "./routes";
import {
  conversationSchema,
  reviewResponseSchema,
  sendMessageRequestSchema,
  sendMessageResponseSchema,
  type SendMessageRequest,
} from "@/lib/contracts/conversation.schemas";

export function getConversation() {
  return request(API_ROUTES.conversation, conversationSchema);
}

export function sendMessage(input: SendMessageRequest) {
  return request(API_ROUTES.conversationMessages, sendMessageResponseSchema, {
    method: "POST",
    body: sendMessageRequestSchema.parse(input),
  });
}

export function requestReview() {
  return request(API_ROUTES.reviews, reviewResponseSchema, { method: "POST" });
}
