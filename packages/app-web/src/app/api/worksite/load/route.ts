import { loadCasoCeroFromCsvDir, loadWorksite } from "@reagenda/db/s0";
import { connection } from "next/server";
import { z } from "zod";
import {
  canonicalRoleSchema,
  worksiteSnapshotSchema,
} from "@/lib/contracts/v1.1.schemas";
import { resolveServerActor } from "@/lib/s0/actor-context";

const loadRequestBodySchema = z.union([
  z.object({
    mode: z.literal("caso-cero-csv"),
    actorId: z.string().min(1).optional(),
    role: canonicalRoleSchema.optional(),
  }),
  z.object({
    mode: z.literal("snapshot").optional(),
    actorId: z.string().min(1).optional(),
    role: canonicalRoleSchema.optional(),
    snapshot: worksiteSnapshotSchema,
  }),
]);

export async function POST(request: Request) {
  await connection();

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Cuerpo JSON inválido." },
      { status: 400 },
    );
  }

  // Permite detectar errores de snapshot (ej. HU-1 cruce de obra) y devolver detalles claros
  // sin perder la versión anterior en SQLite.
  const envelopeSchema = z.object({
    mode: z.enum(["caso-cero-csv", "snapshot"]).optional(),
    actorId: z.string().min(1).optional(),
    role: canonicalRoleSchema.optional(),
    snapshot: z.unknown().optional(),
  });

  const envelope = envelopeSchema.safeParse(rawBody);
  if (!envelope.success) {
    return Response.json(
      {
        ok: false,
        error: "Solicitud de carga inválida.",
        errors: envelope.error.issues.map((issue) => ({
          rowRef: issue.path.join(".") || "body",
          reason: issue.message,
        })),
      },
      { status: 422 },
    );
  }

  const snapshotWorkId =
    envelope.data.mode === "caso-cero-csv"
      ? undefined
      : typeof (envelope.data.snapshot as { workId?: unknown } | undefined)
            ?.workId === "string"
        ? (envelope.data.snapshot as { workId: string }).workId
        : undefined;

  const resolved = await resolveServerActor(request, {
    actorId: envelope.data.actorId,
    role: envelope.data.role,
    workId: snapshotWorkId,
  });

  if (!resolved.ok) {
    return Response.json(
      { ok: false, error: resolved.error },
      { status: resolved.status },
    );
  }

  if (envelope.data.mode === "caso-cero-csv") {
    const csvSnapshot = loadCasoCeroFromCsvDir();
    const result = await loadWorksite(csvSnapshot, resolved.actor);
    return Response.json(result, { status: result.status });
  }

  const parsed = loadRequestBodySchema.safeParse(rawBody);
  if (!parsed.success || parsed.data.mode === "caso-cero-csv") {
    return Response.json(
      {
        ok: false,
        error:
          "Revisión rechazada por inconsistencias; se conserva la versión anterior.",
        errors: parsed.success
          ? []
          : parsed.error.issues.map((issue) => ({
              rowRef: issue.path.join(".") || "snapshot",
              reason: issue.message,
            })),
      },
      { status: 422 },
    );
  }

  const result = await loadWorksite(parsed.data.snapshot, resolved.actor);
  return Response.json(result, { status: result.status });
}
