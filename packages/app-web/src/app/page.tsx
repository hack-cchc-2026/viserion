const pasos = [
  {
    titulo: "Vigila las partidas",
    texto: "Cada mañana revisa si material, documentos y cuadrillas llegan a tiempo para cada bloque de trabajo.",
  },
  {
    titulo: "Coordina con responsables",
    texto: "Pregunta al proveedor, avisa a abastecimiento y a bodega, y entiende sus respuestas en texto libre.",
  },
  {
    titulo: "Terreno decide",
    texto: "Si falta material, propone otro frente para la cuadrilla. Nada cambia sin la aprobación del jefe de terreno.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#0c0c0c] text-zinc-100">
      <header className="flex items-center gap-2.5 px-6 py-5 sm:px-12">
        <span className="size-3 rounded-[3px] bg-[#ffe600]" aria-hidden />
        <span className="text-lg font-extrabold tracking-tight">Leadway</span>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16 sm:px-12">
        <span className="w-fit rounded-full border border-[#6b6100] px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-[#ffe600]">
          Próximamente
        </span>

        <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
          Las partidas de tu obra, <span className="text-[#ffe600]">en tiempo y forma.</span>
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-400">
          Leadway es un agente que anticipa faltantes de material antes de que paren una cuadrilla y
          coordina con cada responsable la mejor alternativa.
        </p>

        <ol className="mt-14 grid gap-4 sm:grid-cols-3">
          {pasos.map((paso, i) => (
            <li key={paso.titulo} className="rounded-2xl border border-zinc-800 bg-[#141414] p-6">
              <span className="grid size-7 place-items-center rounded-full bg-zinc-800 text-sm font-bold text-[#ffe600]">
                {i + 1}
              </span>
              <h2 className="mt-4 font-bold">{paso.titulo}</h2>
              <p className="mt-2 text-sm leading-6 text-zinc-400">{paso.texto}</p>
            </li>
          ))}
        </ol>
      </main>

      <footer className="border-t border-zinc-900 px-6 py-5 text-sm text-zinc-500 sm:px-12">
        Equipo Viserion · Hack CChC 2026 · Track 2, Agentes para la obra
      </footer>
    </div>
  );
}
