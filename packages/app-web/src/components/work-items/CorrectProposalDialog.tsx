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

type CorrectProposalDialogProps = {
  frontName: string;
  disabled?: boolean;
  onCorrect: (reason: string) => void;
};

export function CorrectProposalDialog({ frontName, disabled, onCorrect }: CorrectProposalDialogProps) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();

  return (
    <AlertDialog onOpenChange={(open) => !open && setReason("")}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="h-11" disabled={disabled}>
          Corregir
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Corregir la propuesta</AlertDialogTitle>
          <AlertDialogDescription>
            Cuéntale a Leadway por qué no se puede trabajar en el {frontName}. Descarta ese frente y busca otro. El plan
            no cambia.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="correct-reason">Motivo</Label>
          <Textarea
            id="correct-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={`Por ejemplo: el ${frontName} no se puede, faltan los eléctricos`}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
          <AlertDialogAction className="h-11" disabled={!trimmed} onClick={() => onCorrect(trimmed)}>
            Corregir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
