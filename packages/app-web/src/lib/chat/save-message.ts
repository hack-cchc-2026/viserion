import { randomUUID } from "node:crypto";
import { prisma, type PrismaClient } from "@reagenda/db";
import type { CanonicalRole } from "@reagenda/db/contracts";
import { parsePaintNotice, siguienteInstante } from "@reagenda/agent";
import type { MessageEntry } from "../contracts/conversation.schemas";

type Actor = { actorId: string; role: CanonicalRole; workId: string };

const chatEvidence = (input: { workId: string; revision: number; source: string; eventId: string; at: string; actorId: string }) =>
  JSON.stringify({
    workId: input.workId,
    revision: input.revision,
    source: input.source,
    sourceRecordId: input.eventId,
    observedAt: input.at,
    receivedAt: input.at,
    reportedBy: input.actorId,
    actorId: input.actorId,
    verificationStatus: "verificado",
    validUntil: null,
  });

type SaveMessageResult =
  | { ok: true; entry: MessageEntry }
  | { ok: false; status: 404 | 423; error: string };

/** Persiste el mensaje y, para Diego, valida y comunica a bodega el aviso de llegada. */
export const saveMessage = async ({
  actor,
  text,
  db = prisma,
}: {
  actor: Actor;
  text: string;
  db?: PrismaClient;
}): Promise<SaveMessageResult> => {
  return db.$transaction(async (tx) => {
    const work = await tx.work.findUnique({
      where: { workId: actor.workId },
      select: { agentPaused: true, revision: true, planVersion: true, simulatedNow: true },
    });
    if (!work) return { ok: false, status: 404, error: "La obra de la sesión ya no está disponible." };
    if (work.agentPaused) return { ok: false, status: 423, error: "El agente está en pausa; el chat está bloqueado." };

    const clock = { workId: actor.workId, simulatedNow: work.simulatedNow };
    const occurredAt = await siguienteInstante(tx, clock);
    const entry: MessageEntry = {
      entryId: `ENT-CHAT-${randomUUID()}`,
      kind: "message",
      occurredAt,
      authorId: actor.actorId,
      text,
    };

    const workItemId = entry.text.match(/\bP-[A-Z]+\b/)?.[0] ??
      (actor.actorId === "ACT-SUB-PIN" || actor.actorId === "ACT-BODEGA" ? "P-PIN" :
        actor.actorId === "ACT-COMPRAS" ? "P-CER" : "P-TAB");
    await tx.auditEventRecord.create({
      data: {
        eventId: entry.entryId,
        workId: actor.workId,
        workItemId,
        proposalId: null,
        revision: work.revision,
        category: "control",
        actorId: actor.actorId,
        role: actor.role,
        action: "mensaje_chat",
        summary: entry.text,
        reason: null,
        occurredAt,
        evidenceJson: chatEvidence({ workId: actor.workId, revision: work.revision, source: "chat_interno", eventId: entry.entryId, at: occurredAt, actorId: actor.actorId }),
        resultingPlanVersion: work.planVersion,
      },
    });

    if (actor.actorId !== "ACT-SUB-PIN") return { ok: true, entry };

    const parsed = parsePaintNotice(entry.text);
    const requirement = await tx.materialRequirement.findUnique({
      where: { workId_requirementId: { workId: actor.workId, requirementId: "REQ-PPIN-PINTURA" } },
    });
    const dateIsCurrent = parsed.status === "valid" && parsed.date >= work.simulatedNow.slice(0, 10);
    const valid = parsed.status === "valid" && requirement?.workItemId === "P-PIN" &&
      requirement.materialId === parsed.materialId && requirement.unit === parsed.unit && dateIsCurrent;
    const clarification = parsed.status === "incomplete"
      ? `Diego, me falta ${parsed.fields.join(", ")}. Envíame esos datos de forma explícita; mientras tanto no aviso a bodega.`
      : valid
        ? null
        : "Diego, la fecha, el material o la unidad no coinciden con P-PIN. Confírmame los datos para avisar a bodega.";

    if (clarification) {
      const responseId = `ENT-CHAT-${randomUUID()}`;
      const responseAt = await siguienteInstante(tx, clock);
      await tx.auditEventRecord.create({
        data: {
          eventId: responseId,
          workId: actor.workId,
          workItemId: "P-PIN",
          proposalId: null,
          revision: work.revision,
          category: "control",
          actorId: "AGENTE",
          role: "agent",
          action: "solicitar_aclaracion_interna",
          summary: clarification,
          reason: null,
          occurredAt: responseAt,
          evidenceJson: chatEvidence({ workId: actor.workId, revision: work.revision, source: "s6_validacion_aviso", eventId: responseId, at: responseAt, actorId: actor.actorId }),
          resultingPlanVersion: work.planVersion,
        },
      });
      return { ok: true, entry };
    }

    if (parsed.status !== "valid") return { ok: true, entry };
    const noticeId = `AV-aviso_recepcion_confirmado-${actor.workId}-P-PIN-${parsed.materialId}-R${work.revision}`;
    const existing = await tx.internalNotice.findUnique({ where: { noticeId }, select: { noticeId: true } });
    if (!existing) {
      const body = `P-PIN: Diego confirma ${parsed.quantity} ${parsed.unit} de pintura para ${parsed.date} a las ${parsed.time}. Se comunica a Marta; el stock no cambia.`;
      await tx.internalNotice.create({
        data: {
          noticeId,
          workId: actor.workId,
          workItemId: "P-PIN",
          materialId: parsed.materialId,
          kind: "aviso_recepcion_confirmado",
          revision: work.revision,
          recipientId: "ACT-BODEGA",
          recipientRole: "warehouse",
          body,
        },
      });
      const noticeAt = await siguienteInstante(tx, clock);
      await tx.auditEventRecord.create({
        data: {
          eventId: `EVT-${noticeId}`,
          workId: actor.workId,
          workItemId: "P-PIN",
          proposalId: null,
          revision: work.revision,
          category: "aviso",
          actorId: "AGENTE",
          role: "agent",
          action: "avisar_recepcion_subcontratista",
          summary: body,
          reason: null,
          occurredAt: noticeAt,
          evidenceJson: chatEvidence({ workId: actor.workId, revision: work.revision, source: "s6_mensaje_original", eventId: entry.entryId, at: noticeAt, actorId: actor.actorId }),
          resultingPlanVersion: work.planVersion,
        },
      });
    }
    return { ok: true, entry };
  });
};
