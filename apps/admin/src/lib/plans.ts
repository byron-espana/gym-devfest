export const INTERVALS: Record<string, string> = {
  "1": "Mensual",
  "3": "Trimestral",
  "6": "Semestral",
  "12": "Anual",
};

/** "cada mes", "cada 3 meses" */
export function intervalLabel(months: number) {
  return months === 1 ? "al mes" : `cada ${months} meses`;
}
