"use client";

import { useState } from "react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type RejectProposalDialogProps = {
  disabled?: boolean;
  onReject?: (reason: string) => void;
};

export function RejectProposalDialog({ disabled, onReject }: RejectProposalDialogProps) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();

  return (
    <AlertDialog onOpenChange={(open) => !open && setReason("")}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" className="h-11" disabled={disabled}>
          Rechazar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Rechazar la propuesta</AlertDialogTitle>
          <AlertDialogDescription>
            Escribe el motivo. Queda registrado y el plan no cambia.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="reject-reason">Motivo</Label>
          <Textarea
            id="reject-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Por ejemplo: el piso 6 no está liberado"
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            className="h-11"
            disabled={!trimmed}
            onClick={() => onReject?.(trimmed)}
          >
            Rechazar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
