import type { z } from "zod";
import { apiErrorSchema } from "@/lib/contracts/api-error.schemas";

export const API_MOCKS_ENABLED =
  process.env.NEXT_PUBLIC_API_MOCKS === "true" && process.env.NODE_ENV !== "production";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
};

async function send(path: string, { method = "GET", body }: RequestOptions): Promise<Response> {
  if (API_MOCKS_ENABLED) {
    const { handleMockRequest } = await import("./mock");
    return handleMockRequest(path, { method, body });
  }
  return fetch(path, {
    method,
    cache: "no-store",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function request<T>(path: string, schema: z.ZodType<T>, options: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await send(path, options);
  } catch {
    throw new ApiError(0, "No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.");
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = apiErrorSchema.safeParse(payload);
    if (error.success) throw new ApiError(response.status, error.data.error);
    throw new ApiError(
      response.status,
      response.status === 404
        ? "Esta función todavía no está disponible en el servidor."
        : `El servidor respondió con un error (${response.status}).`,
    );
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(response.status, "La respuesta del servidor no tiene el formato esperado.");
  }
  return parsed.data;
}
