/**
 * Valida una cédula ecuatoriana: 10 dígitos, provincia válida, tercer dígito
 * menor que 6 y dígito verificador con el algoritmo módulo 10 del Registro Civil.
 */
export function isValidCedula(value: string): boolean {
  if (!/^\d{10}$/.test(value)) {
    return false;
  }
  const digits = [...value].map(Number);
  const province = digits[0] * 10 + digits[1];
  if (!((province >= 1 && province <= 24) || province === 30) || digits[2] >= 6) {
    return false;
  }
  const sum = digits.slice(0, 9).reduce((total, digit, index) => {
    const product = digit * (index % 2 === 0 ? 2 : 1);
    return total + (product > 9 ? product - 9 : product);
  }, 0);
  return (10 - (sum % 10)) % 10 === digits[9];
}

/** Pasaporte: entre 5 y 20 letras o números. */
export function isValidPassport(value: string): boolean {
  return /^[A-Z0-9]{5,20}$/.test(value);
}
