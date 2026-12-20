import { decideProposal } from "@reagenda/agent";
import { prisma } from "@reagenda/db";
import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import { proposalDecisionRequestSchema, proposalDecisionResponseSchema } from "@/lib/contracts/proposal-decision.schemas";

export const POST = async (request: NextRequest, { params }: { params: Promise<{ proposalId: string }> }) => {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: resolved.status });

  const input = proposalDecisionRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ ok: false, error: "La decisión requiere un motivo." }, { status: 422 });

  const { proposalId } = await params;
  const { actorId, role, workId } = resolved.actor;
  const result = await decideProposal({ db: prisma, actor: { actorId, role, workId }, proposalId, input: input.data });
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: result.status });

  const parsed = proposalDecisionResponseSchema.safeParse({
    proposal: result.proposal,
    replacement: result.replacement,
    decision: result.decision,
  });
  if (!parsed.success) {
    console.error("POST /api/proposals/[proposalId]/decision fuera de contrato", parsed.error.issues);
    return Response.json({ ok: false, error: "La decisión no tiene el formato esperado." }, { status: 500 });
  }
  return Response.json(parsed.data);
};
