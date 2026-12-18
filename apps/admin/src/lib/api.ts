import "server-only";
import { redirect } from "next/navigation";
import { clientIpHeaders } from "./client-ip";
import { serviceAuthHeaders } from "./service-auth";
import { getSessionToken } from "./session";

const API_URL = process.env.API_URL ?? "http://localhost:3000/v1";

/** Error de la API en formato RFC 9457 (Problem Details). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
    readonly errors: string[] = [],
  ) {
    super(detail);
  }
}

/**
 * Llama a la API desde el servidor con el token de la sesión.
 * Si la sesión venció, manda al login.
 */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getSessionToken();
  if (!token) {
    redirect("/login");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(await serviceAuthHeaders()),
      ...init.headers,
    },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/logout");
  }
  if (!response.ok) {
    throw await toApiError(response);
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

/** Llamada sin sesión: solo para el login. */
export async function publicApi<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(await clientIpHeaders()),
      ...(await serviceAuthHeaders()),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) {
    throw await toApiError(response);
  }
  return (await response.json()) as T;
}

async function toApiError(response: Response) {
  const problem = (await response.json().catch(() => ({}))) as {
    detail?: string;
    errors?: string[];
  };
  return new ApiError(
    response.status,
    problem.detail ?? "No pudimos completar la operación.",
    problem.errors ?? [],
  );
}
