import { NextResponse } from "next/server";

/**
 * Redirección relativa ("Location: /login"). El navegador la resuelve contra la dirección
 * que tiene abierta. Con una URL absoluta armada en el servidor, detrás de Docker o de un
 * proxy el host puede ser el interno (localhost:3001) y el navegador no llega.
 * Solo para route handlers: proxy.ts exige una URL absoluta.
 */
export function redirectTo(path: `/${string}`) {
  return new NextResponse(null, { status: 307, headers: { Location: path } });
}
