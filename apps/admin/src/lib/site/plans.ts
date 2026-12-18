import "server-only";
import { cacheLife } from "next/cache";
import { serviceAuthHeaders } from "../service-auth";
import type { PublicPlan } from "./pricing";

const API_URL = process.env.API_URL ?? "http://localhost:3000/v1";
const BUSINESS_SLUG = process.env.BUSINESS_SLUG ?? "gym-devfest";

/**
 * Planes activos del negocio, desde la API de Mensualia.
 * Lo llama el servidor del sitio: el navegador nunca habla con la API.
 * Si la API no responde, devuelve null y el sitio sigue en pie sin precios.
 */
export async function getPlans(): Promise<PublicPlan[] | null> {
  try {
    return await fetchPlans();
  } catch (error) {
    console.error("Planes: no se pudo llamar a la API", error);
    return null;
  }
}

/**
 * Guardado un minuto en el servidor del sitio: muchas visitas son una sola llamada a la API.
 * Sin caché, todo el tráfico del sitio llega a la API desde la misma IP y agota su límite
 * de peticiones (auditoría del 17 dic). Si la API cae, se sigue mostrando lo último hasta una hora.
 * Un fallo lanza un error y no se guarda: la siguiente visita vuelve a intentar.
 */
async function fetchPlans(): Promise<PublicPlan[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  // 8 s: en Cloud Run la API puede estar dormida y tarda unos segundos en arrancar.
  const response = await fetch(`${API_URL}/public/businesses/${BUSINESS_SLUG}/plans`, {
    headers: await serviceAuthHeaders(),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`La API respondió ${response.status}`);
  }
  const body = (await response.json()) as { plans: PublicPlan[] };
  return body.plans;
}
