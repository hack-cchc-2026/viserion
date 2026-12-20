"use client";

import { ScanSearch } from "lucide-react";
import { useRef } from "react";
import { Notice } from "@/components/status/Notice";
import { Button } from "@/components/ui/button";
import { useDailyAnalysis } from "@/hooks/use-admin-mutations";

export const DailyAnalysisCard = () => {
  const analysis = useDailyAnalysis();
  const running = useRef(false);
  const start = () => {
    if (running.current) return;
    running.current = true;
    analysis.mutate(undefined, { onSettled: () => { running.current = false; } });
  };

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-sm">
      <h2 className="font-semibold">Análisis preventivo global</h2>
      <Button type="button" variant="outline" className="h-11" disabled={analysis.isPending} onClick={start}>
        <ScanSearch aria-hidden />
        Analizar todas las obras
      </Button>
      {analysis.isPending && <Notice tone="info">Análisis en curso…</Notice>}
      {analysis.isError && (
        <Notice tone="error">No se pudo confirmar el resultado. Puedes volver a intentarlo.</Notice>
      )}
      {analysis.isSuccess && (
        <Notice tone={analysis.data.failed > 0 ? "info" : "success"}>
          <strong>{analysis.data.failed > 0 ? "Resultado con fallos" : "Análisis finalizado"}</strong>
          <ul className="lw-tabular mt-1">
            <li>Completadas {analysis.data.completed}</li>
            <li>Pausadas {analysis.data.paused}</li>
            <li>Fallidas {analysis.data.failed}</li>
          </ul>
        </Notice>
      )}
    </section>
  );
};
