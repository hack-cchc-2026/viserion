import { casoCeroMocks, type BlockShortage, type CanonicalRole } from "@reagenda/db/contracts";
import { ChatMessage, DateDivider } from "@/components/conversation/ChatMessage";
import type { BlockStatus } from "@/components/status/BlockStatusBadge";
import { Notice } from "@/components/status/Notice";
import type { ControlItem } from "@/components/work-items/ControlList";
import { ProposalCard, type ProposalState } from "@/components/work-items/ProposalCard";
import { ShortageCard, type ShortageRow } from "@/components/work-items/ShortageCard";

export const CASE_ZERO_STEPS = ["alert", "proposal", "awaiting", "applied"] as const;
export type CaseZeroStep = (typeof CASE_ZERO_STEPS)[number];

const { obraCargada, faltantePorBloque, respuestaInterpretada, propuesta, decision } = casoCeroMocks;

const dayFormat = new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const timeFormat = new Intl.DateTimeFormat("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Santiago" });

function dateParts(date: string) {
  const parts = dayFormat.formatToParts(new Date(`${date}T00:00:00Z`));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return { weekday: part("weekday"), day: part("day"), month: part("month") };
}

function shortDay(date: string) {
  const { weekday, day } = dateParts(date);
  return `${weekday.slice(0, 3)} ${day}`;
}

function longDay(date: string) {
  const { weekday, day } = dateParts(date);
  return `${weekday} ${day}`;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function plural(quantity: number, unit: string) {
  return `${quantity} ${quantity === 1 ? unit : `${unit}s`}`;
}

function joinWithAnd(items: string[]) {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : (items[0] ?? "");
}

function actorByRole(role: CanonicalRole) {
  const actor = obraCargada.actors.find((item) => item.role === role);
  if (!actor) throw new Error(`Missing actor for role ${role}`);
  return actor;
}

function blockStatus(shortage: BlockShortage): BlockStatus {
  if (shortage.shortageQuantity > 0) return "short";
  if (shortage.coveredByStock >= shortage.requiredQuantity) return "covered";
  return "at_risk";
}

const frontName = (frontId: string) => obraCargada.fronts.find((front) => front.frontId === frontId)?.name ?? frontId;
const aliasOf = (assignmentId: string) =>
  faltantePorBloque.shortages.find((item) => item.assignmentId === assignmentId)?.aliasId ?? assignmentId;

export const siteManager = actorByRole("site_manager");
const supplier = actorByRole("supplier");
const subcontractor = actorByRole("subcontractor");
const crew = obraCargada.crews.find((item) => item.ownerActorId === subcontractor.actorId);
const workItemId = faltantePorBloque.workItemId;
const unit = faltantePorBloque.shortages[0]?.unit ?? "unidad";

const shortageRows: ShortageRow[] = faltantePorBloque.shortages.map((shortage) => ({
  id: shortage.assignmentId,
  label: shortage.aliasId ?? shortage.assignmentId,
  front: frontName(shortage.frontId),
  day: shortDay(shortage.date),
  required: shortage.requiredQuantity,
  covered: shortage.coveredByStock + shortage.coveredByProjection,
  shortage: shortage.shortageQuantity,
  status: blockStatus(shortage),
}));

const totalRequired = faltantePorBloque.shortages.reduce((sum, item) => sum + item.requiredQuantity, 0);
const affectedDates = [...new Set(faltantePorBloque.shortages.map((item) => item.date))];
const firstShortDate = faltantePorBloque.shortages.find((item) => item.shortageQuantity > 0)?.date;
const affectedDate =
  faltantePorBloque.shortages.find((item) => item.assignmentId === propuesta.affectedAssignments[0])?.date ?? "";
const affectedAliases = joinWithAnd(propuesta.affectedAssignments.map(aliasOf));
const recommended = propuesta.alternatives.find((item) => item.frontId === propuesta.recommendedFrontId);
const recommendedFront = (recommended?.frontName ?? "").toLowerCase();
const crewName = (crew?.name ?? "la cuadrilla").toLowerCase();
const appliedVersion = Math.max(...decision.decisions.map((item) => item.resultingPlanVersion));

const proposalChecks: ControlItem[] = recommended
  ? [
      { label: "Hay material compatible libre en bodega", met: recommended.checks.freeMaterial },
      {
        label: `Predecesoras y liberación del ${recommendedFront} al día`,
        met: recommended.checks.predecessorsReady && recommended.checks.frontReleased === true,
      },
      {
        label: "Misma cuadrilla, mismo trabajo",
        met: recommended.checks.sameSpecialty && recommended.checks.crewAvailable,
      },
    ].map(({ label, met }) => ({ label, state: met ? "met" : "blocked" }))
  : [];

const proposalStateByStep: Record<Exclude<CaseZeroStep, "alert">, { state: ProposalState; label: string }> = {
  proposal: { state: "open", label: "Vigente" },
  awaiting: { state: "awaiting", label: `Esperando a ${subcontractor.personaName}` },
  applied: { state: "applied", label: `Aplicada · v${appliedVersion}` },
};

export function CaseZeroThread({ step, viewerRole }: { step: CaseZeroStep; viewerRole: CanonicalRole }) {
  const reached = (target: CaseZeroStep) => CASE_ZERO_STEPS.indexOf(step) >= CASE_ZERO_STEPS.indexOf(target);
  const start = dateParts(obraCargada.simulatedNow.slice(0, 10));
  const proposalState = step === "alert" ? null : proposalStateByStep[step];

  return (
    <>
      <DateDivider>
        {capitalize(start.weekday)} {start.day} de {start.month}
      </DateDivider>
      <ChatMessage kind="agent" author="Leadway" time={timeFormat.format(new Date(obraCargada.simulatedNow))}>
        Las <strong>{totalRequired}</strong> {unit}s de <strong>{workItemId}</strong> para los tabiques del{" "}
        {joinWithAnd(affectedDates.map((date, index) => (index ? `el ${longDay(date)}` : longDay(date))))} no tienen despacho confirmado. Le pregunto
        a {supplier.personaName} por la orden de compra.
      </ChatMessage>
      {reached("proposal") && (
        <>
          <ChatMessage kind="person" author={supplier.personaName} roleLabel={supplier.roleLabel}>
            {respuestaInterpretada.original}
          </ChatMessage>
          <ChatMessage
            kind="agent"
            author="Leadway"
            attachments={
              <>
                <ShortageCard
                  title={`La cuenta · ${workItemId}`}
                  rows={shortageRows}
                  totalLabel={`Faltan · stock físico ${faltantePorBloque.physicalStockOnHand ?? "sin dato"}`}
                  totalValue={plural(faltantePorBloque.totalShortageQuantity, unit)}
                  source={{ author: supplier.personaName, text: respuestaInterpretada.original }}
                />
                {proposalState && (
                  <ProposalCard
                    title={`Propuesta · ${workItemId}`}
                    state={proposalState.state}
                    stateLabel={proposalState.label}
                    summary={
                      <>
                        El {longDay(affectedDate)}, mover {affectedAliases} al <strong>{recommendedFront}</strong>,
                        para que la {crewName} no quede sin trabajo.
                      </>
                    }
                    checks={proposalChecks}
                    note={`Nada se reserva ni cambia en el plan hasta que apruebes y ${subcontractor.personaName} confirme.`}
                    canAct={viewerRole === "site_manager"}
                  />
                )}
              </>
            }
          >
            Con esas entregas, el {firstShortDate ? dateParts(firstShortDate).weekday : ""} la {crewName} se queda sin
            material. Esta es la cuenta:
          </ChatMessage>
        </>
      )}
      {reached("awaiting") && (
        <>
          <ChatMessage kind="self">Apruebo la propuesta.</ChatMessage>
          <ChatMessage kind="agent" author="Leadway">
            Listo. Le pedí conformidad a <strong>{subcontractor.personaName}</strong>, subcontratista de la cuadrilla. El
            plan no cambia hasta que confirme.
          </ChatMessage>
        </>
      )}
      {reached("applied") && (
        <>
          <ChatMessage kind="person" author={subcontractor.personaName} roleLabel={subcontractor.roleLabel}>
            Confirmo, la cuadrilla va al {recommendedFront} el {dateParts(affectedDate).weekday}.
          </ChatMessage>
          <Notice tone="success">
            Plan actualizado a la <strong>versión {appliedVersion}</strong>: {affectedAliases} en el {recommendedFront}{" "}
            el {longDay(affectedDate)}. Quedó registrado con tu aprobación y la de {subcontractor.personaName}.
          </Notice>
        </>
      )}
    </>
  );
}
