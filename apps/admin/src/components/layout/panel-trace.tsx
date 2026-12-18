"use client";

import { useEffect } from "react";
import { markPanelShown } from "@/lib/panel-trace";

/**
 * Marca la ventana como "aquí se vio el panel" (ver lib/panel-trace) y evita el bfcache:
 * si Safari restaura una pantalla del panel con el botón Atrás (event.persisted), se pide
 * de nuevo al servidor, que manda al login si la sesión ya se cerró.
 */
export function PanelTrace() {
  useEffect(() => {
    markPanelShown();
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
  return null;
}
