import Image from "next/image";
import {
  Bell,
  Calculator,
  CircleCheck,
  MessageSquare,
  Shuffle,
  type LucideIcon,
} from "lucide-react";
import { BotonTema } from "@/components/BotonTema";
import { VersionApp } from "@/components/VersionApp";

// Caso cero de docs/DEFINICION-FUNCIONAL.md §10.1. Datos ficticios.
const caso: { icono: LucideIcon; paso: string; texto: string }[] = [
  {
    icono: Bell,
    paso: "Detecta",
    texto: "Lunes 8:00. Las 120 planchas para los tabiques del jueves y el viernes no tienen despacho confirmado. Avisa al jefe de terreno.",
  },
  {
    icono: MessageSquare,
    paso: "Pregunta",
    texto: 'Le pregunta al proveedor por la orden de compra. Él responde con sus palabras: "mando 70 el miércoles y 50 el lunes 21".',
  },
  {
    icono: Calculator,
    paso: "Calcula",
    texto: "Calcula por día: el jueves alcanza (usa 65). El viernes faltan 50 de 55. La cuadrilla se quedaría sin trabajo.",
  },
  {
    icono: Shuffle,
    paso: "Propone",
    texto: "Propone otro trabajo para ese viernes: armar la estructura del piso 6 con los perfiles que ya están en bodega.",
  },
  {
    icono: CircleCheck,
    paso: "Terreno decide",
    texto: "El jefe de terreno aprueba y el subcontratista confirma. Recién ahí cambia el plan.",
  },
];

// Cinco preguntas del Anexo 1 de las bases (docs/equipo-hackathon/JURADO.md).
const preguntas = [
  { pregunta: "¿Quién es el dueño?", respuesta: "El jefe de terreno. Compras apoya y el subcontratista confirma su cuadrilla." },
  { pregunta: "¿Cuándo actúa?", respuesta: "Cada mañana al revisar las partidas, y cada vez que alguien responde." },
  { pregunta: "¿Hasta dónde llega solo?", respuesta: "Pregunta, entiende la respuesta, calcula y propone. No compra, no cambia material ni mueve una cuadrilla sin aprobación." },
  { pregunta: "¿Cómo se corrige?", respuesta: "La persona corrige o rechaza. El agente recalcula y vuelve a pedir la aprobación." },
  { pregunta: "¿Qué necesita en una empresa?", respuesta: "El plan semanal, las órdenes de compra, el stock con sus guías de despacho y quién responde por cada cosa." },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-fondo text-texto">
      <header className="flex items-center gap-2.5 px-6 py-5 sm:px-12">
        <Image src="/marca/leadway-isotipo-light-v1.svg" alt="" width={28} height={28} priority className="dark:hidden" />
        <Image src="/marca/leadway-isotipo-dark-v1.svg" alt="" width={28} height={28} priority className="hidden dark:block" />
        <span className="font-display text-lg font-extrabold tracking-tight">Leadway</span>
        <BotonTema />
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-24 px-6 py-16 sm:px-12">
        <section>
          <h1 className="max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Que ninguna cuadrilla llegue a la obra <span className="text-lw-teal">y no tenga con qué trabajar.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-texto/75">
            Leadway es un agente que revisa cada mañana si el material de cada partida llega a tiempo. Si algo falla,
            pregunta al proveedor, calcula qué falta y propone otro trabajo. El jefe de terreno decide.
          </p>
        </section>

        <section aria-labelledby="problema">
          <h2 id="problema" className="font-display text-2xl font-bold">El problema</h2>
          <p className="mt-4 max-w-2xl leading-7 text-texto/75">
            Una cuadrilla llega a trabajar y el material no está. Recién ahí se descubre que el proveedor no lo despachó
            a tiempo. La jornada se pierde o se improvisa. Las señales estaban días antes: una orden de compra sin fecha de
            despacho confirmada. Pero nadie tiene tiempo de revisar, cada mañana, cada orden de compra contra el trabajo
            de la semana.
          </p>
        </section>

        <section aria-labelledby="caso">
          <h2 id="caso" className="font-display text-2xl font-bold">Un caso de punta a punta</h2>
          <p className="mt-2 text-sm text-texto/75">Obra ficticia. Tabiques de los pisos 5 y 6.</p>
          <ol className="mt-8 flex flex-col gap-6">
            {caso.map(({ icono: Icono, paso, texto }) => (
              <li key={paso} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-superficie text-lw-teal">
                  <Icono className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-display font-bold">{paso}</p>
                  <p className="lw-tabular mt-1 leading-7 text-texto/75">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="preguntas">
          <h2 id="preguntas" className="font-display text-2xl font-bold">Cinco preguntas, cinco respuestas</h2>
          <dl className="mt-8 grid gap-4 sm:grid-cols-2">
            {preguntas.map(({ pregunta, respuesta }) => (
              <div key={pregunta} className="rounded-2xl border border-texto/10 bg-superficie p-6">
                <dt className="font-display font-bold">{pregunta}</dt>
                <dd className="mt-2 text-sm leading-6 text-texto/75">{respuesta}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="flex flex-col gap-2 border-t border-texto/10 px-6 py-5 text-sm text-texto/75 sm:flex-row sm:items-center sm:justify-between sm:px-12">
        <p>Equipo Viserion · Hack CChC 2026 · Track 2, Agentes para la obra</p>
        <VersionApp />
      </footer>
    </div>
  );
}
