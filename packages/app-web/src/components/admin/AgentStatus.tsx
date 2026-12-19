import { Activity, Pause } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type AgentStatusProps = {
  paused: boolean;
  pausedBy?: string;
  pausedAt?: string;
  canControl: boolean;
  pending?: boolean;
  onPause?: () => void;
  onResume?: () => void;
};

export function AgentStatus({ paused, pausedBy, pausedAt, canControl, pending, onPause, onResume }: AgentStatusProps) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-4 text-sm">
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">Agente</h3>
        {paused ? (
          <Badge variant="warning">
            <Pause aria-hidden />
            Pausado
          </Badge>
        ) : (
          <Badge variant="outline">
            <Activity aria-hidden className="text-acento" />
            Agente activo
          </Badge>
        )}
      </header>
      {paused ? (
        <p>
          Pausado por {pausedBy}
          {pausedAt && (
            <>
              {" "}
              a las <span className="lw-tabular">{pausedAt}</span>
            </>
          )}
          . Leadway no envía mensajes, no propone ni aplica cambios hasta que se reanude.
        </p>
      ) : (
        <p className="text-muted-foreground">Leadway revisa las partidas y coordina con cada cargo.</p>
      )}
      {canControl &&
        (paused ? (
          <Button className="h-11" onClick={onResume} disabled={pending}>
            Reanudar
          </Button>
        ) : (
          <Button variant="outline" className="h-11" onClick={onPause} disabled={pending}>
            Pausar agente
          </Button>
        ))}
    </section>
  );
}
