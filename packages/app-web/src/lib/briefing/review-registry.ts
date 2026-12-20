// present-site-manager-briefing 3.2 (design.md, decisión 4): una sola revisión por obra a la vez.
// Módulo puro (sin servidor ni base) para poder probar el bloqueo con tareas lentas simuladas.

export type Run<Step, End> = {
  steps: Step[];
  end: End | null;
  listeners: Set<() => void>;
  done: Promise<End>;
};

export function createReviewRegistry<Step, End>() {
  const runs = new Map<string, Run<Step, End>>();

  return {
    isRunning: (key: string) => runs.has(key),
    /** Registra la corrida de inmediato (sin esperas entre la consulta y el registro) o devuelve null si ya hay una. */
    claim(key: string, task: (push: (step: Step) => void) => Promise<End>): Run<Step, End> | null {
      if (runs.has(key)) return null;
      const run: Run<Step, End> = { steps: [], end: null, listeners: new Set(), done: Promise.resolve(null as End) };
      const notify = () => run.listeners.forEach((listener) => listener());
      runs.set(key, run);
      run.done = Promise.resolve()
        .then(() =>
          task((step) => {
            run.steps.push(step);
            notify();
          }),
        )
        .then((end) => {
          run.end = end;
          runs.delete(key);
          notify();
          return end;
        });
      return run;
    },
  };
}

/** Recorre los pasos ya ocurridos y los nuevos hasta el cierre; sirve a cualquier pestaña que se sume. */
export async function* followRun<Step, End>(run: Run<Step, End>): AsyncGenerator<{ step: Step } | { end: End }> {
  let sent = 0;
  while (true) {
    while (sent < run.steps.length) yield { step: run.steps[sent++] };
    if (run.end !== null) {
      yield { end: run.end };
      return;
    }
    await new Promise<void>((resolve) => {
      const listener = () => {
        run.listeners.delete(listener);
        resolve();
      };
      run.listeners.add(listener);
    });
  }
}
