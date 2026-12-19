import { prisma } from "@reagenda/db";
import type { CanonicalRole } from "@reagenda/db/contracts";
import type { ActorContext } from "@reagenda/db/s0";

export const DEMO_SESSION_COOKIE = "leadway_session";

function readCookieValue(
  cookieHeader: string | null,
  name: string,
): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export type ResolvedActorResult =
  | { ok: true; actor: ActorContext; fromSession: boolean }
  | { ok: false; status: 401 | 403; error: string };

/**
 * Resuelve la identidad del actor en servidor.
 * - Si existe cookie de sesión (`add-demo-role-login`), deriva actor, rol y obra desde SQLite
 *   y rechaza intentos de suplantación o acceso a otra obra.
 * - Si aún no hay cookie (pruebas por API previas a la integración de login 1.2),
 *   usa el contexto provisto por la petición tras validar esquema.
 */
export async function resolveServerActor(
  request: Request,
  fallback?: { actorId?: string; role?: CanonicalRole; workId?: string },
): Promise<ResolvedActorResult> {
  const sessionId = readCookieValue(
    request.headers.get("cookie"),
    DEMO_SESSION_COOKIE,
  );

  if (sessionId) {
    const session = await prisma.demoSession.findUnique({
      where: { id: sessionId },
      include: { account: true },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt.getTime() <= Date.now() ||
      !session.account.loginEnabled
    ) {
      return {
        ok: false,
        status: 401,
        error: "Sesión inválida, revocada o expirada.",
      };
    }

    const sessionActor: ActorContext = {
      actorId: session.account.actorId,
      role: session.account.role as CanonicalRole,
      workId: session.account.workId,
    };

    if (fallback?.actorId && fallback.actorId !== sessionActor.actorId) {
      return {
        ok: false,
        status: 403,
        error: "No se permite suplantar otro actor en la petición.",
      };
    }
    if (fallback?.role && fallback.role !== sessionActor.role) {
      return {
        ok: false,
        status: 403,
        error: "El rol indicado no coincide con la sesión autenticada.",
      };
    }
    if (fallback?.workId && fallback.workId !== sessionActor.workId) {
      return {
        ok: false,
        status: 403,
        error: "La sesión autenticada no tiene acceso a la obra solicitada.",
      };
    }

    return { ok: true, actor: sessionActor, fromSession: true };
  }

  if (!fallback?.actorId || !fallback?.role) {
    return {
      ok: false,
      status: 401,
      error: "Se requiere una sesión válida o un contexto de actor para esta operación.",
    };
  }

  return {
    ok: true,
    actor: {
      actorId: fallback.actorId,
      role: fallback.role,
      ...(fallback.workId ? { workId: fallback.workId } : {}),
    },
    fromSession: false,
  };
}
