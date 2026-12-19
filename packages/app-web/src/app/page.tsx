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
    <div className="flex min-h-full flex-1 flex-col bg-fondo text-texto">
      <header className="flex items-center gap-2.5 px-6 py-5 sm:px-12">
        <span className="size-3 rounded-marca bg-acento" aria-hidden />
        <span className="text-lg font-extrabold tracking-tight">Leadway</span>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-16 sm:px-12">
        <span className="w-fit rounded-full border border-acento-borde px-3 py-1 text-xs font-bold uppercase tracking-etiqueta text-acento">
          Próximamente
        </span>

        <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-titular tracking-tight sm:text-6xl">
          Las partidas de tu obra, <span className="text-acento">en tiempo y forma.</span>
        </h1>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-texto-secundario">
          Leadway es un agente que anticipa faltantes de material antes de que paren una cuadrilla y
          coordina con cada responsable la mejor alternativa.
        </p>

        <ol className="mt-14 grid gap-4 sm:grid-cols-3">
          {pasos.map((paso, i) => (
            <li key={paso.titulo} className="rounded-tarjeta border border-borde bg-superficie p-6">
              <span className="grid size-7 place-items-center rounded-full bg-superficie-alta text-sm font-bold text-acento">
                {i + 1}
              </span>
              <h2 className="mt-4 font-bold">{paso.titulo}</h2>
              <p className="mt-2 text-sm leading-6 text-texto-secundario">{paso.texto}</p>
            </li>
          ))}
        </ol>
      </main>

      <footer className="border-t border-borde px-6 py-5 text-sm text-texto-secundario sm:px-12">
        Equipo Viserion · Hack CChC 2026 · Track 2, Agentes para la obra
      </footer>
    </div>
  );
}
