import "server-only";
import type { NextRequest } from "next/server";
import type { CanonicalRole } from "@reagenda/db/contracts";
import { getDemoSessionAccount } from "@reagenda/db/s0";
import { DEMO_SESSION_COOKIE } from "./session";

export async function resolveWorksiteAdmin(
  request: NextRequest,
  requested?: { actorId?: string; role?: CanonicalRole; workId?: string },
) {
  const actor = await getDemoSessionAccount(request.cookies.get(DEMO_SESSION_COOKIE)?.value);
  if (!actor) {
    return { ok: false, status: 401, error: "Inicia sesión para continuar." } as const;
  }

  const { searchParams } = new URL(request.url);
  if (
    actor.role !== "admin" ||
    searchParams.getAll("actorId").some((id) => id !== actor.actorId) ||
    searchParams.getAll("role").some((role) => role !== actor.role) ||
    searchParams.getAll("workId").some((id) => id !== actor.workId) ||
    (requested?.actorId !== undefined && requested.actorId !== actor.actorId) ||
    (requested?.role !== undefined && requested.role !== actor.role) ||
    (requested?.workId !== undefined && requested.workId !== actor.workId)
  ) {
    return { ok: false, status: 403, error: "No tienes acceso a esta operación." } as const;
  }

  return { ok: true, actor } as const;
}

const CHAT_ROLES: readonly CanonicalRole[] = ["admin", "site_manager", "procurement", "warehouse", "subcontractor"];

/** Chat de la obra: administración y terreno, siempre con el actor y la obra de la sesión. */
export const resolveChatActor = async (request: NextRequest) => {
  const actor = await getDemoSessionAccount(request.cookies.get(DEMO_SESSION_COOKIE)?.value);
  if (!actor) {
    return { ok: false, status: 401, error: "Inicia sesión para continuar." } as const;
  }
  const { searchParams } = new URL(request.url);
  if (
    !CHAT_ROLES.includes(actor.role) ||
    searchParams.getAll("actorId").some((id) => id !== actor.actorId) ||
    searchParams.getAll("workId").some((id) => id !== actor.workId)
  ) {
    return { ok: false, status: 403, error: "No tienes acceso a esta operación." } as const;
  }
  return { ok: true, actor } as const;
};
