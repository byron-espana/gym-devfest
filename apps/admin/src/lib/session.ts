import "server-only";
import { cookies, headers } from "next/headers";

export const SESSION_COOKIE = "mensualia_session";

/**
 * En producción la cookie solo viaja por HTTPS. El Docker local corre por http://localhost:
 * Chrome lo tolera, pero Safari no reenvía una cookie Secure por HTTP y la sesión se pierde
 * al navegar. COOKIE_SECURE=false la apaga, pero solo si el panel se abrió por localhost:
 * si la variable se copia a otro ambiente, ahí se ignora y la cookie sigue Secure.
 */
async function secureCookie() {
  if (process.env.NODE_ENV !== "production") return false;
  if (process.env.COOKIE_SECURE !== "false") return true;
  const host = (await headers()).get("host") ?? "";
  return !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
}

/**
 * El token de la API vive en una cookie httpOnly: el JavaScript del navegador
 * no puede leerlo. Solo el servidor de Next.js lo usa para llamar a la API.
 */
export async function setSession(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: await secureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
