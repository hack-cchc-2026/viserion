"use client";

import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { Notice } from "@/components/status/Notice";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signIn } from "@/lib/auth/actions";
import type { QuickLoginAccount } from "@/lib/auth/demo-login";
import { QuickLoginList } from "./QuickLoginList";

const INITIAL_STATE = { email: "", error: null, invalidCredentials: false };
const FIELD_CLASS = "h-12 rounded-md border-texto/50 pl-10 md:text-base";
const FIELD_ICON_CLASS = "pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-texto/60";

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
  const [showPassword, setShowPassword] = useState(false);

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
            <div className="relative">
              <Mail className={FIELD_ICON_CLASS} aria-hidden />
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
            </div>
          </Field>

          <Field data-disabled={pending || undefined}>
            <FieldLabel htmlFor="password">Contraseña</FieldLabel>
            <div className="relative">
              <LockKeyhole className={FIELD_ICON_CLASS} aria-hidden />
              <Input
                id="password"
                ref={password}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                maxLength={256}
                required
                disabled={pending}
                aria-invalid={invalidCredentials || undefined}
                aria-describedby={invalidCredentials ? "login-error" : undefined}
                className={`${FIELD_CLASS} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={showPassword}
                aria-controls="password"
                className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-md text-texto/60 outline-none hover:text-texto focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {showPassword ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
              </button>
            </div>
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
