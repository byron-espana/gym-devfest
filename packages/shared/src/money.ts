/** IVA vigente en Ecuador, en porcentaje. */
export const VAT_RATE = 15;

export interface VatSplit {
  /** Precio final que paga el cliente, en centavos. */
  total: number;
  /** Parte gravada con IVA, en centavos. */
  base: number;
  /** IVA, en centavos. */
  vat: number;
  /** Tasa usada, en porcentaje. */
  rate: number;
  /**
   * true si el IVA es exactamente la tasa aplicada a la base, redondeada al centavo.
   * Con algunos precios (por ejemplo $35,00) no existe una base exacta: el IVA queda
   * con un centavo de diferencia. La suma siempre cuadra; la factura
   * del SRI puede no aceptarlo. Ver docs/accepted-risks.md.
   */
  exact: boolean;
}

/**
 * Separa un precio final con IVA en base e impuesto.
 * Todo en centavos enteros: nunca se usa float para dinero.
 * El IVA es el resto, así base + vat === total siempre.
 */
export function splitVat(total: number, rate: number = VAT_RATE): VatSplit {
  if (!Number.isSafeInteger(total) || total <= 0) {
    throw new RangeError('El monto debe ser un número entero de centavos mayor que cero.');
  }
  const base = Math.round((total * 100) / (100 + rate));
  const vat = total - base;
  return { total, base, vat, rate, exact: Math.round((base * rate) / 100) === vat };
}

/**
 * Convierte lo que escribe una persona ("35", "35,50", "$ 1.234,56", "1,234.56")
 * en centavos. Devuelve null si el texto no es un monto válido.
 * Trabaja con el texto, no con float, para no perder centavos.
 */
export function parseUsdToCents(input: string): number | null {
  const clean = input.replace(/[$\s]/g, '');
  const match = /^(\d{1,3}(?:([.,])\d{3})*|\d+)(?:([.,])(\d{1,2}))?$/.exec(clean);
  if (!match) {
    return null;
  }
  const [, integerPart, thousandsSeparator, decimalSeparator, decimals = ''] = match;
  if (thousandsSeparator && thousandsSeparator === decimalSeparator) {
    return null;
  }
  // "1,234" es ambiguo: no sabemos si son mil o un peso con 234. Se rechaza.
  if (thousandsSeparator && !decimalSeparator) {
    return null;
  }
  const dollars = Number(integerPart.replace(/[.,]/g, ''));
  const cents = Number(decimals.padEnd(2, '0'));
  const total = dollars * 100 + cents;
  return Number.isSafeInteger(total) ? total : null;
}

/** "1.000" o "1,234": un solo separador seguido de 3 dígitos. Puede ser mil o un dólar. */
export function isAmbiguousAmount(input: string): boolean {
  return /^\d{1,3}[.,]\d{3}$/.test(input.replace(/[$\s]/g, ''));
}

/**
 * Centavos → "$1.234,56" (formato de Ecuador).
 * Sin Intl a propósito: sus datos cambian entre Node y cada navegador (espacios, abreviaturas,
 * posición del signo) y el panel muestra montos renderizados en el servidor y en el navegador;
 * si el texto no coincide, React falla al hidratar.
 */
export function formatUsd(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const absolute = Math.abs(Math.round(cents));
  const dollars = String(Math.floor(absolute / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rest = String(absolute % 100).padStart(2, '0');
  return `${sign}$${dollars},${rest}`;
}
