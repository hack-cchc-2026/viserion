export const API_ROUTES = {
  conversation: "/api/conversation",
  conversationMessages: "/api/conversation/messages",
  inbox: "/api/inbox",
  reviews: "/api/reviews",
  proposalDecision: (proposalId: string) => `/api/proposals/${encodeURIComponent(proposalId)}/decision`,
  auditLog: "/api/audit-log",
  agentControl: "/api/agent/control",
} as const;
