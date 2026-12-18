/** Un plan tal como lo publica la API de Mensualia para el sitio. */
export interface PublicPlan {
  id: string;
  name: string;
  description: string;
  /** Precio final con IVA, en centavos. */
  priceCents: number;
  intervalMonths: number;
}

export interface PlanOffer extends PublicPlan {
  /** "al mes", "cada 3 meses", "al año". */
  period: string;
  /** Lo que cuesta cada mes, en centavos, si el plan dura más de un mes. */
  monthlyCents: number | null;
}

export function periodLabel(months: number): string {
  if (months === 1) return "al mes";
  if (months === 12) return "al año";
  return `cada ${months} meses`;
}

/**
 * Prepara los planes para mostrarlos: periodo y precio por mes.
 * No calcula "ahorros": no hay un plan de referencia confiable (un plan de estudiante
 * más barato los haría negativos). Si el negocio ofrece un descuento, lo dice en la descripción.
 */
export function toOffers(plans: PublicPlan[]): PlanOffer[] {
  return plans.map((plan) => ({
    ...plan,
    period: periodLabel(plan.intervalMonths),
    monthlyCents: plan.intervalMonths > 1 ? Math.round(plan.priceCents / plan.intervalMonths) : null,
  }));
}

/** Separa dólares y centavos para mostrar el precio grande: 3450 → { dollars: "34", cents: "50" }. */
export function priceParts(cents: number): { dollars: string; cents: string } {
  const dollars = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return { dollars, cents: (cents % 100).toString().padStart(2, "0") };
}
