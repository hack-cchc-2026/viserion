"use client";

import { LogOut } from "lucide-react";
import { useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { endSession, signOut } from "@/lib/auth/actions";
import { SIGNED_OUT_PATH } from "@/lib/auth/paths";

type SignOutButtonProps = {
  variant?: "icon" | "full";
};

export function useSignOut() {
  const [pending, startTransition] = useTransition();

  function run() {
    startTransition(async () => {
      await endSession();
      window.location.replace(SIGNED_OUT_PATH);
    });
  }

  return { pending, run };
}

export function SignOutButton({ variant = "icon" }: SignOutButtonProps) {
  const { pending, run } = useSignOut();

  function signOutAndReload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run();
  }

  return (
    <form action={signOut} onSubmit={signOutAndReload}>
      {variant === "full" ? (
        <Button type="submit" variant="outline" className="h-12 w-full" disabled={pending}>
          Cerrar sesión
        </Button>
      ) : (
        <Button
          type="submit"
          variant="outline"
          size="icon"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          className="size-11 rounded-full"
          disabled={pending}
        >
          <LogOut aria-hidden />
        </Button>
      )}
    </form>
  );
}
