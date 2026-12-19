"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

const CLAVE = "tema";

// Se ejecuta en <head> antes de pintar: usa la elección guardada o, si no hay, la del sistema.
export const SCRIPT_TEMA = `try{var t=localStorage.getItem("${CLAVE}");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

function suscribir(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observador.disconnect();
}

const esOscuro = () => document.documentElement.classList.contains("dark");

export function BotonTema() {
  const oscuro = useSyncExternalStore(suscribir, esOscuro, () => false);

  function alternar() {
    const siguiente = !oscuro;
    document.documentElement.classList.toggle("dark", siguiente);
    try {
      localStorage.setItem(CLAVE, siguiente ? "dark" : "light");
    } catch {
      // Sin almacenamiento (modo privado): el cambio dura solo esta visita.
    }
  }

  const accion = oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
  const Icono = oscuro ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={accion}
      title={accion}
      className="ml-auto grid size-9 place-items-center rounded-full border border-texto/15 text-texto hover:bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lw-teal"
    >
      <Icono className="size-4" aria-hidden />
    </button>
  );
}
