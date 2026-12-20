"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createDemoSession, getDemoSessionAccount, revokeDemoSession } from "@reagenda/db/s0";
import { homePathFor, SIGNED_OUT_PATH } from "./paths";
import { DEMO_SESSION_COOKIE } from "./session";

type LoginState = { email: string; error: string | null; invalidCredentials: boolean };

export async function signIn(_state: LoginState, form: FormData): Promise<LoginState> {
  const submittedEmail = form.get("email");
  const password = form.get("password");
  const email = typeof submittedEmail === "string" ? submittedEmail.trim() : "";
  const rejected = {
    email: email.slice(0, 254),
    error: "No pudimos iniciar sesión con esos datos. Revisa tu correo electrónico y contraseña.",
    invalidCredentials: true,
  };

  if (!email || email.length > 254 || typeof password !== "string" || !password || password.length > 256) {
    return rejected;
  }

  const cookieStore = await cookies();
  let session: Awaited<ReturnType<typeof createDemoSession>>;
  try {
    session = await createDemoSession(email, password, cookieStore.get(DEMO_SESSION_COOKIE)?.value);
  } catch {
    return { email, error: "No pudimos iniciar sesión. Intenta de nuevo.", invalidCredentials: false };
  }

  if (!session) return rejected;
  cookieStore.set(DEMO_SESSION_COOKIE, session.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: session.expiresAt,
  });
  const account = await getDemoSessionAccount(session.id);
  redirect(account ? homePathFor(account.role) : "/sesion");
}

export async function endSession() {
  const cookieStore = await cookies();
  await revokeDemoSession(cookieStore.get(DEMO_SESSION_COOKIE)?.value);
  cookieStore.delete(DEMO_SESSION_COOKIE);
}

export async function signOut() {
  await endSession();
  redirect(SIGNED_OUT_PATH);
}
