import { buildAuditLog, buildConversation, buildInbox } from "./responses";
import { buildBriefing } from "./briefing";
import { controlAgent, decide, hydrateFromUrl, resetScenario, review, ScenarioError, sendViewerMessage } from "./scenario";
import type { RequestOptions } from "../http";
import { API_ROUTES } from "../routes";
import { agentControlRequestSchema, resetWorksiteRequestBodySchema } from "@/lib/contracts/admin.schemas";
import { sendMessageRequestSchema } from "@/lib/contracts/conversation.schemas";
import { proposalDecisionRequestSchema } from "@/lib/contracts/proposal-decision.schemas";

const LATENCY_MS = 300;
const decisionPath = /^\/api\/proposals\/([^/]+)\/decision$/;

let hydrated = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function fail(status: number, error: string) {
  return json({ ok: false, error }, status);
}

function route(path: string, method: string, body: unknown): Response {
  if (method === "GET" && path === API_ROUTES.conversation) return json(buildConversation());
  if (method === "GET" && path === API_ROUTES.inbox) return json(buildInbox());
  if (method === "POST" && path === API_ROUTES.reviews) return json({ newEntries: review() });
  if (method === "GET" && path === API_ROUTES.auditLog) return json(buildAuditLog());
  if (method === "GET" && path === API_ROUTES.briefing) return json(buildBriefing());

  if (method === "POST" && path === API_ROUTES.agentControl) {
    const input = agentControlRequestSchema.safeParse(body);
    if (!input.success) return fail(422, "La acción sobre el agente no es válida.");
    return json(controlAgent(input.data.action));
  }

  if (method === "POST" && path === API_ROUTES.worksiteReset) {
    const input = resetWorksiteRequestBodySchema.safeParse(body);
    if (!input.success) return fail(422, "Solicitud de reinicio inválida.");
    return json(resetScenario(input.data.reason));
  }

  if (method === "POST" && path === API_ROUTES.conversationMessages) {
    const input = sendMessageRequestSchema.safeParse(body);
    if (!input.success) return fail(422, "El mensaje está vacío o es demasiado largo.");
    return json({ entry: sendViewerMessage(input.data.text) });
  }

  const decision = method === "POST" ? decisionPath.exec(path) : null;
  if (decision) {
    const input = proposalDecisionRequestSchema.safeParse(body);
    if (!input.success) return fail(422, "La decisión requiere un motivo.");
    // add-live-multiuser-chat: la conformidad de Luis solo existe con la API real.
    if (input.data.action === "confirmar_cuadrilla" || input.data.action === "declinar_cuadrilla") {
      return fail(422, "Los datos de prueba no simulan la conformidad del subcontratista.");
    }
    return json(decide(decodeURIComponent(decision[1]), input.data));
  }

  return fail(404, `La ruta ${method} ${path} no existe en los datos de prueba.`);
}

export async function handleMockRequest(path: string, { method = "GET", body }: RequestOptions): Promise<Response> {
  if (!hydrated) {
    hydrated = true;
    hydrateFromUrl(typeof window === "undefined" ? "" : window.location.search);
  }
  await new Promise((resolve) => setTimeout(resolve, LATENCY_MS));
  try {
    return route(path, method, body);
  } catch (error) {
    if (error instanceof ScenarioError) return fail(error.status, error.message);
    throw error;
  }
}
