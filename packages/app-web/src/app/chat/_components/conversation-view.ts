import type { AlternativeProposal, BlockShortage } from "@reagenda/db/contracts";
import type { BlockStatus } from "@/components/status/BlockStatusBadge";
import type { ControlItem } from "@/components/work-items/ControlList";
import type { ProposalOption } from "@/components/work-items/ProposalOptionsDialog";
import type { ConformityBlock, ConformityState } from "@/components/work-items/ConformityCard";
import type { ProposalState } from "@/components/work-items/ProposalCard";
import type { ShortageRow } from "@/components/work-items/ShortageCard";
import { AGENT_AUTHOR_ID, type ConformityRequestEntry, type Conversation, type ShortageEntry } from "@/lib/contracts/conversation.schemas";
import { longDay, shortDay } from "@/lib/format/dates";
import { joinWithAnd } from "@/lib/format/text";

export type Author =
  | { kind: "agent"; name: string }
  | { kind: "self"; name: string }
  | { kind: "person"; name: string; roleLabel: string };

export function authorOf(conversation: Conversation, authorId: string): Author {
  if (authorId === AGENT_AUTHOR_ID) return { kind: "agent", name: "Leadway" };
  const actor = conversation.actors.find((item) => item.actorId === authorId);
  if (authorId === conversation.viewerActorId) return { kind: "self", name: actor?.personaName ?? "Tú" };
  return { kind: "person", name: actor?.personaName ?? "Persona sin identificar", roleLabel: actor?.roleLabel ?? "" };
}

function frontName(conversation: Conversation, frontId: string | null) {
  return conversation.fronts.find((front) => front.frontId === frontId)?.name ?? frontId ?? "otro frente";
}

function blockStatus(shortage: BlockShortage): BlockStatus {
  if (shortage.shortageQuantity > 0) return "short";
  if (shortage.coveredByStock >= shortage.requiredQuantity) return "covered";
  return "at_risk";
}

export function shortageRows(conversation: Conversation, entry: ShortageEntry): ShortageRow[] {
  return entry.evaluation.shortages.map((shortage) => ({
    id: shortage.assignmentId,
    label: shortage.aliasId ?? shortage.assignmentId,
    front: frontName(conversation, shortage.frontId),
    day: shortDay(shortage.date),
    required: shortage.requiredQuantity,
    covered: shortage.coveredByStock + shortage.coveredByProjection,
    shortage: shortage.shortageQuantity,
    status: blockStatus(shortage),
  }));
}

function latestShortages(conversation: Conversation) {
  const entry = conversation.entries.findLast((item) => item.kind === "shortage");
  return entry?.kind === "shortage" ? entry.evaluation.shortages : [];
}

function crewOwnerName(conversation: Conversation, crewId: string | undefined) {
  const crew = conversation.crews.find((item) => item.crewId === crewId);
  const owner = conversation.actors.find((actor) => actor.actorId === crew?.ownerActorId);
  return { crewName: crew?.name.toLowerCase() ?? "la cuadrilla", ownerName: owner?.personaName ?? "el subcontratista" };
}

export type ProposalView = {
  state: ProposalState;
  stateLabel: string;
  frontName: string;
  aliases: string;
  date: string;
  crewName: string;
  ownerName: string;
  moves: Array<{ assignment: string; frontName: string; crewName: string }>;
  checks: ControlItem[];
  options: ProposalOption[];
  statusReason?: string;
};

export function proposalView(conversation: Conversation, proposal: AlternativeProposal): ProposalView {
  const shortages = latestShortages(conversation);
  const affected = proposal.affectedAssignments.map((id) => shortages.find((item) => item.assignmentId === id));
  const aliases = joinWithAnd(proposal.affectedAssignments.map((id, index) => affected[index]?.aliasId ?? id));
  const date = affected[0]?.date ? longDay(affected[0].date) : "";
  const { crewName, ownerName } = crewOwnerName(conversation, affected[0]?.crewId);
  const moves = (proposal.moves ?? []).map((move) => ({
    assignment: shortages.find((item) => item.assignmentId === move.assignmentId)?.aliasId ?? move.assignmentId,
    frontName: frontName(conversation, move.frontId).toLowerCase(),
    crewName: crewOwnerName(conversation, move.crewId).crewName,
  }));
  const recommended = proposal.alternatives.find((item) => item.frontId === proposal.recommendedFrontId);
  const front = frontName(conversation, proposal.recommendedFrontId).toLowerCase();

  const checks: ControlItem[] = recommended
    ? [
        { label: "Hay material compatible libre en bodega", met: recommended.checks.freeMaterial },
        {
          label: `Predecesoras y liberación del ${front} al día`,
          met: recommended.checks.predecessorsReady && recommended.checks.frontReleased === true,
        },
        { label: "Misma cuadrilla, mismo trabajo", met: recommended.checks.sameSpecialty && recommended.checks.crewAvailable },
      ].map(({ label, met }) => ({ label, state: met ? "met" : "blocked" }))
    : [];

  const options: ProposalOption[] = proposal.alternatives.map((item) => ({
    id: item.frontId,
    name: item.frontName,
    eligible: item.eligible,
    recommended: item.frontId === proposal.recommendedFrontId,
    reasons: item.reasons,
  }));

  const stateByStatus: Record<AlternativeProposal["status"], { state: ProposalState; label: string }> = {
    propuesta: { state: "open", label: conversation.agentPaused ? "Bloqueada por la pausa" : "Vigente" },
    invalidada: { state: "replaced", label: "Corregida" },
    espera_conformidad: { state: "awaiting", label: `Esperando a ${ownerName}` },
    aplicada: { state: "applied", label: `Aplicada · v${conversation.planVersion}` },
    rechazada: { state: "rejected", label: "Rechazada" },
  };
  const { state, label } = stateByStatus[proposal.status];
  const closed = proposal.status === "invalidada" || proposal.status === "rechazada";

  return {
    state,
    stateLabel: label,
    frontName: front,
    aliases,
    date,
    crewName,
    ownerName,
    moves,
    checks,
    options,
    statusReason: closed ? proposal.reasons.at(-1) : undefined,
  };
}

export type ConformityView = {
  state: ConformityState;
  stateLabel: string;
  summary: string;
  blocks: ConformityBlock[];
  note: string;
};

/** Tarjeta de conformidad (add-live-multiuser-chat 3.3): textos según quién mira y el estado que entrega el servidor. */
export function conformityView(conversation: Conversation, entry: ConformityRequestEntry): ConformityView {
  const owner = conversation.actors.find((item) => item.actorId === entry.ownerActorId)?.personaName ?? "el subcontratista";
  const isOwner = conversation.viewerActorId === entry.ownerActorId;
  const byStatus: Record<ConformityRequestEntry["status"], { state: ConformityState; label: string }> = {
    pendiente: { state: "pending", label: isOwner ? "Esperando tu respuesta" : `Esperando a ${owner}` },
    confirmada: { state: "confirmed", label: isOwner ? "Confirmaste la cuadrilla" : `${owner} confirmó` },
    declinada: { state: "declined", label: isOwner ? "Respondiste que no puedes" : `${owner} no puede` },
    vencida: { state: "expired", label: "Ya no está vigente" },
  };
  const { state, label } = byStatus[entry.status];
  return {
    state,
    stateLabel: label,
    summary: isOwner
      ? `Terreno aprobó mover tu cuadrilla al ${entry.frontName}. ¿Puedes tomarlo?`
      : `Terreno aprobó mover la cuadrilla de ${owner} al ${entry.frontName}.`,
    blocks: entry.blocks.map((block) => ({
      id: block.assignmentId,
      label: block.aliasId ?? block.assignmentId,
      schedule: `${longDay(block.date)} · ${block.startTime} a ${block.endTime}`,
    })),
    note: "El plan cambia solo cuando el subcontratista confirma. Si no puede, el plan sigue igual.",
  };
}

