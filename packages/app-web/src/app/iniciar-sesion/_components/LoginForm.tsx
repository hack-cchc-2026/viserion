"use client";

import { LoaderCircle } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { Notice } from "@/components/status/Notice";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signIn } from "@/lib/auth/actions";
import type { QuickLoginAccount } from "@/lib/auth/demo-login";
import { QuickLoginList } from "./QuickLoginList";

const INITIAL_STATE = { email: "", error: null, invalidCredentials: false };
const FIELD_CLASS = "h-12 rounded-md border-texto/50 px-3 md:text-base";

export function LoginForm({
  sessionEnded,
  quickLogins,
}: {
  sessionEnded: boolean;
  quickLogins: QuickLoginAccount[];
}) {
  const [state, submit, pending] = useActionState(signIn, INITIAL_STATE);
  const { invalidCredentials } = state;
  const password = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.error) password.current?.focus();
  }, [state]);

  const notice = state.error ? (
    <Notice tone="error" id="login-error">{state.error}</Notice>
  ) : sessionEnded ? (
    <Notice tone="info">Tu sesión terminó. Inicia sesión de nuevo.</Notice>
  ) : null;

  return (
    <div className="mt-6 flex flex-col gap-5" aria-busy={pending}>
      {notice}

      <form action={submit} className="flex flex-col gap-5">
        <FieldGroup>
          <Field data-disabled={pending || undefined}>
            <FieldLabel htmlFor="email">Correo electrónico</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              defaultValue={state.email}
              maxLength={254}
                required
              disabled={pending}
              className={FIELD_CLASS}
            />
          </Field>

          <Field data-disabled={pending || undefined}>
            <FieldLabel htmlFor="password">Contraseña</FieldLabel>
            <Input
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
              className={FIELD_CLASS}
            />
          </Field>
        </FieldGroup>

        <Button type="submit" disabled={pending} className="h-12 w-full rounded-md">
          {pending && <LoaderCircle className="motion-safe:animate-spin" aria-hidden />}
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>

      {quickLogins.length > 0 && (
        <>
          <FieldSeparator>o</FieldSeparator>
          <QuickLoginList options={quickLogins} submit={submit} pending={pending} />
        </>
      )}
    </div>
  );
}
