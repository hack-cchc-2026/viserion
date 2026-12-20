import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "./actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button type="submit" variant="outline" size="icon" aria-label="Cerrar sesión" title="Cerrar sesión" className="size-11 rounded-full">
        <LogOut aria-hidden />
      </Button>
    </form>
  );
}
