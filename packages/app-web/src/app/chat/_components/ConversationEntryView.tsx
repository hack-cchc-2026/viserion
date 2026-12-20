import { authorOf, conformityView, proposalView, shortageRows } from "./conversation-view";
import { ChatMessage } from "@/components/conversation/ChatMessage";
import { Notice } from "@/components/status/Notice";
import { ConformityCard } from "@/components/work-items/ConformityCard";
import { ProposalCard } from "@/components/work-items/ProposalCard";
import { ShortageCard } from "@/components/work-items/ShortageCard";
import type {
  ConformityRequestEntry,
  Conversation,
  ConversationEntry,
  PlanUpdatedEntry,
  ProposalEntry,
} from "@/lib/contracts/conversation.schemas";
import type { ProposalDecisionRequest } from "@/lib/contracts/proposal-decision.schemas";
import { timeOf } from "@/lib/format/dates";
import { plural } from "@/lib/format/text";

const APPROVAL_REASON = "Apruebo la propuesta.";

type ConversationEntryViewProps = {
  conversation: Conversation;
  entry: ConversationEntry;
  canAct: boolean;
  busy: boolean;
  continued?: boolean;
  entering?: boolean;
  onDecide: (proposalId: string, decision: ProposalDecisionRequest) => void;
};

export function ConversationEntryView({ conversation, entry, canAct, busy, continued, entering, onDecide }: ConversationEntryViewProps) {
  const time = timeOf(entry.occurredAt);

  if (entry.kind === "message") {
    const author = authorOf(conversation, entry.authorId);
    return (
      <ChatMessage
        kind={author.kind}
        author={author.name}
        roleLabel={author.kind === "person" ? author.roleLabel : undefined}
        time={time}
        continued={continued}
        entering={entering}
      >
        {entry.text}
      </ChatMessage>
    );
  }

  if (entry.kind === "shortage") {
    const { evaluation, commitment } = entry;
    const unit = evaluation.shortages[0]?.unit ?? "unidad";
    const supplier = authorOf(conversation, commitment.supplierId);
    return (
      <ChatMessage
        kind="agent"
        author="Leadway"
        time={time}
        continued={continued}
        entering={entering}
        attachments={
          <ShortageCard
            title={`La cuenta · ${evaluation.workItemId}`}
            rows={shortageRows(conversation, entry)}
            totalLabel={`Faltan · stock físico ${evaluation.physicalStockOnHand ?? "sin dato"}`}
            totalValue={plural(evaluation.totalShortageQuantity, unit)}
            source={{ author: supplier.name, text: commitment.original }}
          />
        }
      >
        {entry.text}
      </ChatMessage>
    );
  }

  if (entry.kind === "proposal") {
    return <ProposalEntryView conversation={conversation} entry={entry} canAct={canAct} busy={busy} continued={continued} entering={entering} onDecide={onDecide} />;
  }

  if (entry.kind === "conformity_request") {
    return <ConformityEntryView conversation={conversation} entry={entry} busy={busy} continued={continued} entering={entering} onDecide={onDecide} />;
  }

  return <PlanUpdatedView conversation={conversation} entry={entry} />;
}

function ConformityEntryView({
  conversation,
  entry,
  busy,
  continued,
  entering,
  onDecide,
}: Pick<ConversationEntryViewProps, "conversation" | "busy" | "continued" | "entering" | "onDecide"> & { entry: ConformityRequestEntry }) {
  const view = conformityView(conversation, entry);
  return (
    <ChatMessage
      kind="agent"
      author="Leadway"
      time={timeOf(entry.occurredAt)}
      continued={continued}
        entering={entering}
      attachments={
        <ConformityCard
          // Al cambiar el estado se vuelve a montar: el motivo escrito solo se conserva mientras siga pendiente.
          key={entry.status}
          title={`Conformidad · ${entry.workItemId}`}
          state={view.state}
          stateLabel={view.stateLabel}
          summary={view.summary}
          blocks={view.blocks}
          note={view.note}
          canAct={entry.canAct}
          lockedReason={
            conversation.agentPaused ? "No puedes responder mientras el agente está en pausa. Solo administración lo reanuda." : undefined
          }
          busy={busy}
          onConfirm={(reason) =>
            onDecide(entry.proposalId, reason ? { action: "confirmar_cuadrilla", reason } : { action: "confirmar_cuadrilla" })
          }
          onDecline={(reason) => onDecide(entry.proposalId, { action: "declinar_cuadrilla", reason })}
        />
      }
    />
  );
}

function ProposalEntryView({
  conversation,
  entry,
  canAct,
  busy,
  continued,
  entering,
  onDecide,
}: Omit<ConversationEntryViewProps, "entry"> & { entry: ProposalEntry }) {
  const { proposal } = entry;
  const view = proposalView(conversation, proposal);
  const decide = (decision: ProposalDecisionRequest) => onDecide(proposal.proposalId, decision);

  return (
    <ChatMessage
      kind="agent"
      author="Leadway"
      time={timeOf(entry.occurredAt)}
      continued={continued}
        entering={entering}
      attachments={
        <ProposalCard
          title={`Propuesta · ${proposal.workItemId}`}
          state={view.state}
          stateLabel={view.stateLabel}
          summary={
            view.moves.length > 0 ? (
              <>
                El {view.date}, la propuesta distribuye {view.aliases} así:
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {view.moves.map((move) => (
                    <li key={move.assignment}>
                      <strong>{move.assignment}</strong> al <strong>{move.frontName}</strong> con la {move.crewName}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>El {view.date}, mover {view.aliases} al <strong>{view.frontName}</strong>, para que la {view.crewName} no quede sin trabajo.</>
            )
          }
          checks={view.checks}
          note={`Nada se reserva ni cambia en el plan hasta que apruebes y ${view.ownerName} confirme.`}
          frontName={view.frontName}
          options={view.options}
          statusReason={view.statusReason}
          canAct={canAct}
          lockedReason={
            conversation.agentPaused ? "No puedes decidir mientras el agente está en pausa. Solo administración lo reanuda." : undefined
          }
          busy={busy}
          onApprove={() => decide({ action: "aprobar", reason: APPROVAL_REASON })}
          onCorrect={(reason) =>
            proposal.recommendedFrontId && decide({ action: "corregir", frontId: proposal.recommendedFrontId, reason })
          }
          onReject={(reason) => decide({ action: "rechazar", reason })}
        />
      }
    >
      {entry.text}
    </ChatMessage>
  );
}

function PlanUpdatedView({ conversation, entry }: { conversation: Conversation; entry: PlanUpdatedEntry }) {
  const proposalId = entry.decisions[0]?.proposalId;
  const source = conversation.entries.find(
    (item): item is ProposalEntry => item.kind === "proposal" && item.proposal.proposalId === proposalId,
  );
  const view = source ? proposalView(conversation, source.proposal) : null;

  return (
    <Notice tone="success">
      Plan actualizado a la <strong>versión {entry.planVersion}</strong>
      {view && (
        <>
          : {view.aliases} en el {view.frontName} el {view.date}. Quedó registrado con tu aprobación y la de {view.ownerName}
        </>
      )}
      .
    </Notice>
  );
}
