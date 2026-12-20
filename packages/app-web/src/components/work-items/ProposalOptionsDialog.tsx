import { CircleCheck, OctagonX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type ProposalOption = {
  id: string;
  name: string;
  eligible: boolean;
  recommended: boolean;
  reasons: string[];
};

export function ProposalOptionsDialog({ options }: { options: ProposalOption[] }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="col-span-2 h-11 border-dashed text-muted-foreground">
          Ver otras opciones
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-dvh overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Frentes que revisó Leadway</DialogTitle>
          <DialogDescription>Para cada frente, por qué sirve o por qué se descartó.</DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-3">
          {options.map((option) => (
            <li key={option.id} className="flex flex-col gap-2 rounded-xl border border-border px-3 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">{option.name}</p>
                {option.recommended ? (
                  <Badge variant="outline">
                    <CircleCheck aria-hidden />
                    Propuesto
                  </Badge>
                ) : option.eligible ? (
                  <Badge variant="success">
                    <CircleCheck aria-hidden />
                    Viable
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="border-border">
                    <OctagonX aria-hidden />
                    Descartado
                  </Badge>
                )}
              </div>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-xs text-muted-foreground">
                {option.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              Cerrar
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
