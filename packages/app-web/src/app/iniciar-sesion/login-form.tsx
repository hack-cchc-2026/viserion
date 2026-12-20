"use client";

import { Info, LoaderCircle, OctagonX } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { signIn } from "./actions";

const INITIAL_STATE = { email: "", error: null, invalidCredentials: false };
const FIELD_CLASS =
  "h-12 w-full rounded-md border bg-fondo px-3 text-base text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lw-teal disabled:opacity-60";

export function LoginForm({ sessionEnded }: { sessionEnded: boolean }) {
  const [state, submit, pending] = useActionState(signIn, INITIAL_STATE);
  const { invalidCredentials } = state;
  const password = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.error) password.current?.focus();
  }, [state]);

  return (
    <form action={submit} className="mt-6 flex flex-col gap-5" aria-busy={pending}>
      {state.error ? (
        <p id="login-error" role="alert" className="flex items-start gap-2 rounded-md border border-texto/15 px-3 py-3 text-sm">
          <OctagonX className="mt-0.5 size-4 shrink-0 text-lw-red" aria-hidden />
          {state.error}
        </p>
      ) : sessionEnded ? (
        <p role="status" className="flex items-start gap-2 rounded-md border border-texto/15 px-3 py-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-lw-teal" aria-hidden />
          Tu sesión terminó. Inicia sesión de nuevo.
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-sm font-medium">Correo electrónico</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          defaultValue={state.email}
          maxLength={254}
          required
          disabled={pending}
          className={`${FIELD_CLASS} border-texto/50`}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-sm font-medium">Contraseña</label>
        <input
          id="password"
          ref={password}
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={256}
          required
          disabled={pending}
          aria-invalid={invalidCredentials || undefined}
          aria-describedby={invalidCredentials ? "login-error" : undefined}
          className={`${FIELD_CLASS} ${invalidCredentials ? "border-lw-red" : "border-texto/50"}`}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-texto px-4 text-sm font-medium text-fondo hover:bg-texto/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lw-teal disabled:opacity-60"
      >
        {pending && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden />}
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
