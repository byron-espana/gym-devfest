import "server-only";

const METADATA_URL =
  "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity";
/** Google emite el token por una hora; se renueva antes, con margen. */
const TOKEN_TTL_MS = 50 * 60 * 1000;

let cached: { token: string; expiresAt: number } | undefined;

/**
 * En Google Cloud la API es privada: Cloud Run solo la deja pasar con un token de identidad
 * de la cuenta de servicio del panel (permiso run.invoker sobre la API).
 * Va en X-Serverless-Authorization porque Authorization ya lleva el token de la sesión.
 * Sin API_AUDIENCE (local, Docker) no se manda nada.
 */
export async function serviceAuthHeaders(): Promise<Record<string, string>> {
  const audience = process.env.API_AUDIENCE;
  if (!audience) return {};

  if (!cached || cached.expiresAt <= Date.now()) {
    const response = await fetch(`${METADATA_URL}?audience=${encodeURIComponent(audience)}`, {
      headers: { "Metadata-Flavor": "Google" },
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) {
      throw new Error(`No se pudo obtener el token de servicio (${response.status})`);
    }
    cached = { token: await response.text(), expiresAt: Date.now() + TOKEN_TTL_MS };
  }
  return { "X-Serverless-Authorization": `Bearer ${cached.token}` };
}

/** Solo para pruebas. */
export function resetServiceAuthCache() {
  cached = undefined;
}
