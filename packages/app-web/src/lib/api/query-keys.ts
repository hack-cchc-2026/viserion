export const queryKeys = {
  conversation: (actorId: string) => ["conversation", actorId] as const,
  inbox: (actorId: string) => ["inbox", actorId] as const,
  auditLog: (actorId: string) => ["audit-log", actorId] as const,
  briefing: (actorId: string) => ["briefing", actorId] as const,
};
