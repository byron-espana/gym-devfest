import "server-only";
import { headers } from "next/headers";

/**
 * Cabeceras para que la API cuente los límites por navegador y no por el servidor de Next
 * (auditoría del 17 dic). Sin INTERNAL_API_KEY no se manda nada y la API cuenta por conexión.
 *
 * De dónde sale la IP: Next solo llena x-forwarded-for con la IP de la conexión si la petición
 * no la trae; si el navegador manda una, Next la deja pasar tal cual (probado). Por eso:
 * - En un ambiente real, el panel va detrás del proxy del hosting, que agrega la IP real al
 *   final. Se toma la última: el navegador solo puede agregar entradas antes.
 * - Con Next expuesto directo, un atacante puede inventar su IP y saltarse el límite por IP.
 *   No puede bloquear a otros (tendría que adivinar su IP) y el bloqueo por cuenta sigue.
 */
export async function clientIpHeaders(): Promise<Record<string, string>> {
  const key = process.env.INTERNAL_API_KEY;
  if (!key) return {};
  const forwarded = (await headers()).get("x-forwarded-for");
  const ip = forwarded?.split(",").at(-1)?.trim();
  return ip ? { "X-Mensualia-Client-IP": ip, "X-Mensualia-Internal-Key": key } : {};
}
