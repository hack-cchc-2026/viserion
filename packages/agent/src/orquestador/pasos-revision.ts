// present-site-manager-briefing 2.2 (design.md, decisión 2): pasos reales de la revisión preventiva
// y su grupo visible. Es la única tabla: la usan la ruta que transmite el avance, el informe y las pruebas.
import type { NombreHerramienta } from "../tools/contexto.ts";

export const GRUPOS_HERRAMIENTAS = ["compras", "bodega", "proveedores", "cuadrillas", "avisos"] as const;
export type GrupoHerramienta = (typeof GRUPOS_HERRAMIENTAS)[number];

/** Fases fijas de `revisarPreventivamente`, antes y después del bucle con herramientas. */
export type FaseRevision = "despacho" | "suministros" | "avisos_internos" | "agente";
export type PasoRevision = FaseRevision | NombreHerramienta;

type DefinicionPaso = { grupo: GrupoHerramienta | null; texto: string };

const FASES: Record<FaseRevision, DefinicionPaso> = {
  despacho: { grupo: "bodega", texto: "Reviso el despacho de materiales…" },
  suministros: { grupo: "compras", texto: "Reviso órdenes de compra y recepciones…" },
  avisos_internos: { grupo: "avisos", texto: "Aviso a los responsables…" },
  agente: { grupo: null, texto: "Veo si hay que consultar a alguien…" },
};

// Un `Record` sobre todas las herramientas obliga a darle grupo a cada herramienta nueva.
const HERRAMIENTAS: Record<NombreHerramienta, DefinicionPaso> = {
  contactar_proveedores: { grupo: "proveedores", texto: "Consulto a los proveedores…" },
  interpretar_respuesta_proveedor: { grupo: "proveedores", texto: "Leo la respuesta del proveedor…" },
  evaluar_cuadrillas: { grupo: "cuadrillas", texto: "Calculo cuánto falta por día…" },
  redistribuir_carga: { grupo: "cuadrillas", texto: "Busco otro frente para la cuadrilla…" },
  confirmar_propuesta: { grupo: "cuadrillas", texto: "Preparo la propuesta…" },
  notificar_usuarios: { grupo: "avisos", texto: "Aviso a los responsables…" },
  // Herramientas de improve-leadway-agent-chat (Seba): leen el estado vigente y las OC propias.
  revisar_partidas: { grupo: "bodega", texto: "Reviso el estado de las partidas…" },
  listar_ordenes_compra: { grupo: "compras", texto: "Reviso las órdenes de compra…" },
};

const definicion = (paso: PasoRevision): DefinicionPaso =>
  (FASES as Record<string, DefinicionPaso>)[paso] ?? HERRAMIENTAS[paso as NombreHerramienta];

export const grupoDelPaso = (paso: PasoRevision): GrupoHerramienta | null => definicion(paso).grupo;
export const textoDelPaso = (paso: PasoRevision): string => definicion(paso).texto;

/** Grupos en el orden fijo de la pantalla, sin repetidos. */
export const ordenarGrupos = (grupos: Iterable<GrupoHerramienta | null>): GrupoHerramienta[] => {
  const usados = new Set(grupos);
  return GRUPOS_HERRAMIENTAS.filter((grupo) => usados.has(grupo));
};
