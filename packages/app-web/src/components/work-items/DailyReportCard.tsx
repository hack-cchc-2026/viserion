import { BlockStatusBadge } from "@/components/status/BlockStatusBadge";
import { Progress } from "@/components/ui/progress";

export type DailyReportState = "reported" | "zero" | "missing";

type DailyReportCardProps = {
  code: string;
  name: string;
  unit: string;
  total: number;
  executedTotal: number;
  executedToday: number | null;
  scheduledToday: number;
  actualPercent: number;
  plannedPercent: number;
  state: DailyReportState;
  deadline: string;
};

function signed(value: number, unit: string) {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value)} ${unit}`;
}

export function DailyReportCard({
  code,
  name,
  unit,
  total,
  executedTotal,
  executedToday,
  scheduledToday,
  actualPercent,
  plannedPercent,
  state,
  deadline,
}: DailyReportCardProps) {
  const deviation = Math.round(((actualPercent - plannedPercent) / 100) * total);

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-background px-4 py-4 text-sm">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h3 className="lw-tabular font-semibold">{code}</h3>
          <p className="text-muted-foreground">{name}</p>
        </div>
        {state === "missing" && <BlockStatusBadge status="unknown" />}
      </header>

      {state === "missing" ? (
        <p>
          No llegó el parte de hoy antes de las <span className="lw-tabular">{deadline}</span>. El avance del día es
          desconocido, no cero.
        </p>
      ) : (
        <>
          <div className="relative py-1">
            <Progress value={actualPercent} aria-label="Avance real" className="h-2" />
            <span
              aria-hidden
              className="absolute top-0 h-4 w-0.5 -translate-x-1/2 bg-acento"
              style={{ left: `${plannedPercent}%` }}
            />
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
            <dt className="text-muted-foreground">Real</dt>
            <dd className="lw-tabular text-right font-semibold">{actualPercent} %</dd>
            <dt className="text-muted-foreground">Previsto</dt>
            <dd className="lw-tabular text-right">{plannedPercent} %</dd>
            <dt className="text-muted-foreground">Ejecutado hoy</dt>
            <dd className="lw-tabular text-right">
              {executedToday ?? 0} de {scheduledToday} {unit}
              {state === "zero" && <span className="block text-xs text-muted-foreground">Cero informado</span>}
            </dd>
            <dt className="text-muted-foreground">Desviación</dt>
            <dd className="lw-tabular text-right">{signed(deviation, unit)}</dd>
            <dt className="text-muted-foreground">Queda</dt>
            <dd className="lw-tabular text-right">
              {total - executedTotal} de {total} {unit}
            </dd>
          </dl>
        </>
      )}
    </section>
  );
}
