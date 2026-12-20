export const queryKeys = {
  conversation: (actorId: string) => ["conversation", actorId] as const,
  inbox: (actorId: string) => ["inbox", actorId] as const,
};
