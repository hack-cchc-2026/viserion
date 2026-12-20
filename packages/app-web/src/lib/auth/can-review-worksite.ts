import type { CanonicalRole } from "@reagenda/db/contracts";

export const canReviewWorksite = (role: CanonicalRole) =>
  role === "admin" || role === "site_manager";
