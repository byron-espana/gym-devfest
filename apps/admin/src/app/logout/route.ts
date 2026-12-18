import type { NextRequest } from "next/server";
import { redirectTo } from "@/lib/redirect";
import { SESSION_COOKIE } from "@/lib/session";

/**
 * Borra la sesión cuando la API responde 401 (sesión vencida o usuario eliminado).
 * Solo actúa si la navegación viene del propio panel: otro sitio no puede cerrarte la sesión.
 * El botón "Cerrar sesión" usa una server action (POST) y luego recarga /login, no esta ruta.
 */
export function GET(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return redirectTo("/");
  }
  const response = redirectTo("/login");
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
