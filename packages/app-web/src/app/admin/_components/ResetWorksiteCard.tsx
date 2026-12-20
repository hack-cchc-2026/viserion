"use client";

import { RotateCcw } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { useWorksiteReset } from "@/hooks/use-admin-mutations";

type ResetWorksiteCardProps = {
  reset: ReturnType<typeof useWorksiteReset>;
  disabled: boolean;
  onAction: () => void;
};

export function ResetWorksiteCard({ reset, disabled, onAction }: ResetWorksiteCardProps) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-4 text-sm">
      <h3 className="font-semibold">Ensayo de la demo</h3>
      <p className="text-muted-foreground">
        Reiniciar devuelve la obra sintética al plan versión 1, borra el registro y deja el agente activo.
      </p>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" className="h-11" disabled={disabled}>
            <RotateCcw aria-hidden className={reset.isPending ? "animate-spin" : undefined} />
            Reiniciar obra
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Reiniciar la obra sintética?</AlertDialogTitle>
            <AlertDialogDescription>
              El plan vuelve a la versión 1, se borra el registro de P-TAB y el agente queda activo. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" className="h-11" onClick={() => {
                onAction();
                reset.mutate();
              }}>
              Reiniciar obra
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
