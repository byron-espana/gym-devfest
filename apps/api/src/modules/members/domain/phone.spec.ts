import { ECUADOR_MOBILE, normalizeEcuadorPhone } from './phone.js';

describe('normalizeEcuadorPhone', () => {
  it.each([
    ['0991234567', '+593991234567'],
    ['099 123 4567', '+593991234567'],
    ['099-123-4567', '+593991234567'],
    ['593991234567', '+593991234567'],
    ['+593991234567', '+593991234567'],
    // El panel muestra el +593 fijo y la persona escribe el resto, sin el 0.
    ['99 123 4567', '+593991234567'],
    ['991234567', '+593991234567'],
  ])('convierte %s en %s', (input, expected) => {
    expect(normalizeEcuadorPhone(input)).toBe(expected);
  });

  it('deja sin convertir lo que no es un celular ecuatoriano', () => {
    const result = normalizeEcuadorPhone('072345678');
    expect(ECUADOR_MOBILE.test(result)).toBe(false);
  });
});
