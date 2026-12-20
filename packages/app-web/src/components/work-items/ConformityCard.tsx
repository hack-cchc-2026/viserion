"use client";

import { useState } from "react";
import { CircleCheck, Clock, Ban, CircleX } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type ConformityState = "pending" | "confirmed" | "declined" | "expired";

export type ConformityBlock = { id: string; label: string; schedule: string };

type ConformityCardProps = {
  title: string;
  state: ConformityState;
  stateLabel: string;
  summary: string;
  blocks: ConformityBlock[];
  note: string;
  canAct: boolean;
  lockedReason?: string;
  busy?: boolean;
  onConfirm?: (reason: string) => void;
  onDecline?: (reason: string) => void;
};

const badgeByState = { pending: "warning", confirmed: "success", declined: "secondary", expired: "secondary" } as const;
const iconByState = { pending: Clock, confirmed: CircleCheck, declined: CircleX, expired: Ban } as const;

/**
 * Solicitud de conformidad del subcontratista (add-live-multiuser-chat 3.3). Las acciones solo se
 * muestran a quien puede decidir; el servidor vuelve a validarlo. El motivo escrito se conserva si
 * el servidor rechaza la acción, para poder reintentar.
 */
export function ConformityCard({
  title,
  state,
  stateLabel,
  summary,
  blocks,
  note,
  canAct,
  lockedReason,
  busy,
  onConfirm,
  onDecline,
}: ConformityCardProps) {
  const [confirmReason, setConfirmReason] = useState("");
  const [declineReason, setDeclineReason] = useState("");
  const showActions = canAct && state === "pending";
  const disabled = Boolean(lockedReason) || Boolean(busy);
  const inactive = state === "declined" || state === "expired";
  const Icon = iconByState[state];

  return (
    <section
      aria-label={title}
      aria-busy={busy}
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-muted px-3 py-3",
        inactive && "border-dashed bg-background opacity-75",
      )}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{title}</h3>
        <Badge variant={badgeByState[state]}>
          <Icon aria-hidden className="size-3" />
          {stateLabel}
        </Badge>
      </header>
      <p className="text-sm leading-relaxed">{summary}</p>
      <ul className="flex flex-col gap-1 text-sm">
        {blocks.map((block) => (
          <li key={block.id} className="flex items-center justify-between gap-2 rounded-lg bg-background px-2 py-1">
            <span className="font-semibold lw-tabular">{block.label}</span>
            <span className="text-muted-foreground lw-tabular">{block.schedule}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">{note}</p>
      {showActions && lockedReason && <p className="text-xs font-medium">{lockedReason}</p>}
      {showActions && (
        <div className="grid grid-cols-2 gap-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button className="h-11" disabled={disabled}>
                Confirmar cuadrilla
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar la cuadrilla</AlertDialogTitle>
                <AlertDialogDescription>
                  Al confirmar, el plan cambia de versión y se reservan los perfiles. Puedes dejar un comentario.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="flex flex-col gap-2">
                <Label htmlFor="confirm-reason">Comentario (opcional)</Label>
                <Textarea
                  id="confirm-reason"
                  value={confirmReason}
                  onChange={(event) => setConfirmReason(event.target.value)}
                  placeholder="Por ejemplo: la cuadrilla llega a las 8"
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
                <AlertDialogAction className="h-11" onClick={() => onConfirm?.(confirmReason.trim())}>
                  Confirmar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="h-11" disabled={disabled}>
                No puedo
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>No puedo tomar el frente</AlertDialogTitle>
                <AlertDialogDescription>Escribe el motivo. Queda registrado y el plan no cambia.</AlertDialogDescription>
              </AlertDialogHeader>
              <div className="flex flex-col gap-2">
                <Label htmlFor="decline-reason">Motivo</Label>
                <Textarea
                  id="decline-reason"
                  value={declineReason}
                  onChange={(event) => setDeclineReason(event.target.value)}
                  placeholder="Por ejemplo: la cuadrilla está en otra obra ese día"
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  className="h-11"
                  disabled={!declineReason.trim()}
                  onClick={() => onDecline?.(declineReason.trim())}
                >
                  No puedo
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
    </section>
  );
}
