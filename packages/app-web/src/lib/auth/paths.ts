import type { CanonicalRole } from "@reagenda/db/contracts";

export const SIGN_IN_PATH = "/iniciar-sesion";
export const SIGNED_OUT_PATH = `${SIGN_IN_PATH}?sesion=terminada`;
export const WORKSITES_PATH = "/obras";
export const CHAT_PATH = "/chat";
export const ADMIN_PATH = "/admin";

const HOME_BY_ROLE: Partial<Record<CanonicalRole, string>> = {
  site_manager: "/chat",
  warehouse: "/chat",
  procurement: "/chat",
  subcontractor: "/chat",
  admin: "/admin",
};

export function homePathFor(role: CanonicalRole) {
  return HOME_BY_ROLE[role] ?? WORKSITES_PATH;
}
