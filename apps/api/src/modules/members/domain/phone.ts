/**
 * Normaliza un celular ecuatoriano a E.164 (+593 y 9 dígitos), el formato de WhatsApp.
 * Acepta "099 123 4567", "0991234567", "99 123 4567" (sin el 0, con el +593 fijo del panel),
 * "593991234567" y "+593991234567".
 * Si no reconoce el formato, devuelve el texto limpio para que la validación lo rechace.
 */
export function normalizeEcuadorPhone(value: string): string {
  const clean = value.replace(/[\s\-().]/g, '');
  if (/^09\d{8}$/.test(clean)) {
    return `+593${clean.slice(1)}`;
  }
  if (/^9\d{8}$/.test(clean)) {
    return `+593${clean}`;
  }
  if (/^5939\d{8}$/.test(clean)) {
    return `+${clean}`;
  }
  return clean;
}

export const ECUADOR_MOBILE = /^\+5939\d{8}$/;
