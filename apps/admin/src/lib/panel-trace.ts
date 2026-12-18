/**
 * Marca en memoria de la ventana: "aquí se mostró el panel". Sobrevive a las navegaciones
 * de Next (que guardan las pantallas anteriores ocultas en la página) y desaparece con una
 * recarga completa. El login la usa para recargar y no dejar datos de la sesión anterior.
 */
const KEY = "__mensualiaPanelShown";

export function markPanelShown() {
  (window as unknown as Record<string, boolean>)[KEY] = true;
}

export function panelWasShown() {
  return (window as unknown as Record<string, boolean>)[KEY] === true;
}
