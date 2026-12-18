import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "mensualia_session";

/**
 * Chequeo optimista del panel: si no hay cookie de sesión, manda al login.
 * El sitio público (/) y el login no pasan por aquí.
 * La validación real la hace la API en cada llamada.
 */
export function proxy(request: NextRequest) {
  // Una server action sin sesión no se redirige aquí: un 307 a una acción rompe la pantalla
  // ("problema de conexión"). La acción llama a la API y api() manda al login, como Next espera.
  const isServerAction = request.method === "POST" && request.headers.has("next-action");
  if (!request.cookies.has(SESSION_COOKIE) && !isServerAction) {
    // Aquí Next exige una URL absoluta (una relativa da "Invalid URL" y un 500), y en el
    // proxy request.url ya trae el host que pidió el navegador. En route handlers no: ver lib/redirect.
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Solo el panel pide sesión: el sitio público, el login y los íconos quedan abiertos.
  matcher: ["/panel", "/panel/:path*"],
};
