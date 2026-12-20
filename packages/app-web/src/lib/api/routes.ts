export const API_ROUTES = {
  conversation: "/api/conversation",
  conversationMessages: "/api/conversation/messages",
  conversationStream: "/api/conversation/stream",
  inbox: "/api/inbox",
  reviews: "/api/reviews",
  proposalDecision: (proposalId: string) => `/api/proposals/${encodeURIComponent(proposalId)}/decision`,
  auditLog: "/api/audit-log",
  agentControl: "/api/agent/control",
  adminDailyAnalysis: "/api/admin/daily-analysis",
  worksiteReset: "/api/worksite/reset",
  // present-site-manager-briefing 3.2
  briefing: "/api/briefing",
  briefingReview: "/api/briefing/review",
} as const;
