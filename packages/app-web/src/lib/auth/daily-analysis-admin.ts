import type { SessionAccount } from "./session";

const allowedOrigin = () => {
  const configured = process.env.DAILY_ANALYSIS_ADMIN_ORIGIN?.trim();
  const url = configured ? URL.parse(configured) : null;
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
  return url.origin === configured ? url.origin : null;
};

export const canRunDailyAnalysis = (account: Pick<SessionAccount, "actorId" | "role">) =>
  account.role === "admin" &&
  Boolean(allowedOrigin()) &&
  Boolean(process.env.DAILY_ANALYSIS_ADMIN_ACTOR_IDS?.split(",").some((id) => id.trim() === account.actorId));

export const authorizeDailyAnalysisAdmin = (
  account: Pick<SessionAccount, "actorId" | "role"> | null,
  origin: string | null,
) => {
  if (!account) return { ok: false, status: 401, error: "Inicia sesión para continuar." } as const;
  if (!canRunDailyAnalysis(account) || !origin || origin !== allowedOrigin()) {
    return { ok: false, status: 403, error: "No tienes acceso a esta operación." } as const;
  }
  return { ok: true } as const;
};
