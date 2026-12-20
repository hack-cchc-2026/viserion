// present-site-manager-briefing 3.2: informe y pasos simulados (solo con NEXT_PUBLIC_API_MOCKS=true).
// Se derivan del mismo escenario del chat; no reproducen la lógica real de `construirInforme`.
import { worksite } from "./fixtures";
import { proposalWithStatus, review, snapshot } from "./scenario";
import type { Briefing, ReviewEnd, ReviewStep, ToolGroup } from "@/lib/contracts/briefing.schemas";

const STEPS: ReviewStep[] = [
  { step: "despacho", text: "Reviso el despacho de materiales…", group: "bodega" },
  { step: "suministros", text: "Reviso órdenes de compra y recepciones…", group: "compras" },
  { step: "avisos_internos", text: "Aviso a los responsables…", group: "avisos" },
  { step: "agente", text: "Veo si hay que consultar a alguien…", group: null },
  { step: "contactar_proveedores", text: "Consulto a los proveedores…", group: "proveedores" },
];
const USED: ToolGroup[] = ["compras", "bodega", "proveedores", "avisos"];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function buildBriefing(): Briefing {
  const state = snapshot();
  const current = [...state.log].reverse().find((entry) => entry.kind === "proposal");
  const proposal = current?.kind === "proposal" ? proposalWithStatus(current.proposal.proposalId) : null;
  const target = proposal?.alternatives.find((option) => option.frontId === proposal.recommendedFrontId);
  const pending = proposal?.status === "propuesta" && target ? { proposal, target } : null;
  const blocks = pending
    ? pending.proposal.affectedAssignments
        .map((id) => worksite.plan.find((block) => block.assignmentId === id))
        .filter((block) => block !== undefined)
    : [];
  const from = worksite.fronts.find((front) => front.frontId === blocks[0]?.frontId)?.name ?? null;

  return {
    workId: worksite.workId,
    status: state.paused ? "pausado" : state.reviewed ? "listo" : "falta_revisar",
    agentState: state.paused ? "pausado" : pending ? "espera_decision" : state.reviewed ? "esperando_otros" : "al_dia",
    revision: 1,
    planVersion: state.planVersion,
    reviewedAt: state.reviewed ? worksite.simulatedNow : null,
    origin: state.reviewed ? "entry" : null,
    say: pending ? "Faltan planchas para la tabiquería." : state.reviewed ? "Todo avisado. Espero a los proveedores." : "Todavía no reviso lo último de la obra.",
    detail: pending ? `¿Muevo la cuadrilla al ${pending.target.frontName.toLowerCase()}?` : "2 partidas con faltante y 1 en riesgo.",
    decision: pending
      ? {
          proposalId: pending.proposal.proposalId,
          workItemName: "Tabiquería",
          fromFront: from,
          toFront: pending.target.frontName,
          toFrontId: pending.target.frontId,
          blocks: blocks.map(({ date, startTime, endTime }) => ({ date, startTime, endTime })),
          canAct: !state.paused,
        }
      : null,
    waiting: state.reviewed && !pending ? [{ kind: "proveedor", text: "Esperando respuesta del proveedor de tabiquería" }] : [],
    done: state.reviewed
      ? [{ id: "EVT-MOCK-CONSULTA", kind: "consulta", text: "Consulté al proveedor de tabiquería", detail: "por WhatsApp", delivery: "enviado", occurredAt: worksite.simulatedNow }]
      : [],
    toolsUsed: state.reviewed ? USED : [],
    shortageCount: 2,
    atRiskCount: 1,
    workItemsVersion: state.reviewed ? "mock-2" : "mock-1",
    canReview: true,
  };
}

export async function* mockReviewSteps(): AsyncGenerator<{ step: ReviewStep } | { end: ReviewEnd }> {
  for (const step of STEPS) {
    await wait(700);
    yield { step };
  }
  try {
    review();
    yield { end: { ok: true } };
  } catch (error) {
    yield { end: { ok: false, error: error instanceof Error ? error.message : "No pude terminar la revisión." } };
  }
}
