import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { Request } from 'express';

/** Cabeceras con las que el servidor de Next.js dice qué IP tiene el navegador. */
export const CLIENT_IP_HEADER = 'x-mensualia-client-ip';
export const INTERNAL_KEY_HEADER = 'x-mensualia-internal-key';

/**
 * IP del navegador, si la petición viene del servidor de Next.js.
 * Todo el tráfico del sitio llega desde la misma IP (la de Next): sin esto, un solo
 * atacante agota el límite de peticiones del login para todos (auditoría del 17 dic).
 * La cabecera solo vale con la clave interna compartida; si no, cualquiera inventaría su IP.
 */
export function trustedClientIp(request: Request, internalKey = process.env.INTERNAL_API_KEY): string | null {
  const ip = request.headers[CLIENT_IP_HEADER];
  const key = request.headers[INTERNAL_KEY_HEADER];
  if (!internalKey || typeof ip !== 'string' || typeof key !== 'string' || !isIP(ip)) {
    return null;
  }
  return sameSecret(key, internalKey) ? ip : null;
}

/** Compara sin filtrar por tiempo cuántos caracteres coinciden. */
function sameSecret(a: string, b: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}
