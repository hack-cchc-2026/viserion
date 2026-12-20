import { connection, type NextRequest } from "next/server";
import { resolveChatActor } from "@/lib/auth/api-guards";
import {
  proposalDecisionRequestSchema,
  proposalDecisionResponseSchema,
} from "@/lib/contracts/proposal-decision.schemas";
import { decideWorksiteProposal } from "@/lib/s4/decision-service";

/** Decisión humana de terreno sobre una propuesta vigente (S4 · coordinate-material-shortage 2.2). */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ proposalId: string }> },
) {
  await connection();
  const resolved = await resolveChatActor(request);
  if (!resolved.ok) {
    return Response.json(
      { ok: false, error: resolved.error },
      { status: resolved.status },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Cuerpo JSON inválido." },
      { status: 400 },
    );
  }

  const parsedInput = proposalDecisionRequestSchema.safeParse(rawBody);
  if (!parsedInput.success) {
    return Response.json(
      {
        ok: false,
        error: "La decisión requiere una acción válida y un motivo.",
      },
      { status: 422 },
    );
  }

  const { proposalId } = await context.params;
  const result = await decideWorksiteProposal({
    proposalId: decodeURIComponent(proposalId),
    actor: resolved.actor,
    input: parsedInput.data,
  });

  if (!result.ok) {
    return Response.json(
      { ok: false, error: result.error },
      { status: result.status },
    );
  }

  const parsedOutput = proposalDecisionResponseSchema.safeParse(result.data);
  if (!parsedOutput.success) {
    console.error(
      "POST /api/proposals/[proposalId]/decision fuera de contrato",
      parsedOutput.error.issues,
    );
    return Response.json(
      {
        ok: false,
        error: "La respuesta de decisión no tiene el formato esperado.",
      },
      { status: 500 },
    );
  }

  return Response.json(parsedOutput.data);
}
