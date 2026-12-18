import { formatUsd, isAmbiguousAmount, parseUsdToCents, splitVat, VAT_RATE } from './money.js';

describe('splitVat: precio final con IVA → base e impuesto en centavos', () => {
  it('usa el IVA vigente en Ecuador (15 %)', () => {
    expect(VAT_RATE).toBe(15);
  });

  it('separa un precio exacto', () => {
    expect(splitVat(11500)).toMatchObject({ total: 11500, base: 10000, vat: 1500 });
  });

  it('redondea la base al centavo y deja el resto como IVA', () => {
    // $35,00 / 1,15 = 30,4347… → base 3043, IVA 457
    expect(splitVat(3500)).toMatchObject({ total: 3500, base: 3043, vat: 457 });
  });

  it('la suma de base e IVA siempre es el total (el total es la suma de sus componentes)', () => {
    for (let total = 1; total <= 20000; total += 7) {
      const { base, vat } = splitVat(total);
      expect(base + vat).toBe(total);
      expect(Number.isInteger(base) && Number.isInteger(vat)).toBe(true);
    }
  });

  it('indica si el IVA sale exacto de la base (lo que mostrará la factura del SRI)', () => {
    expect(splitVat(11500).exact).toBe(true);
    // 3043 × 15 % = 456,45 → 456, pero el resto es 457: no hay base exacta para $35,00.
    expect(splitVat(3500).exact).toBe(false);
  });

  it('guarda la tasa usada', () => {
    expect(splitVat(11500).rate).toBe(15);
  });

  it('rechaza montos que no son centavos enteros y positivos', () => {
    expect(() => splitVat(0)).toThrow();
    expect(() => splitVat(-100)).toThrow();
    expect(() => splitVat(10.5)).toThrow();
  });
});

describe('parseUsdToCents: texto que escribe una persona → centavos', () => {
  it.each([
    ['35', 3500],
    ['35,5', 3550],
    ['35.50', 3550],
    ['$ 1.234,56', 123456],
    ['1,234.56', 123456],
    ['0,99', 99],
    ['1234,56', 123456],
    ['1.234.567,89', 123456789],
    ['0', 0],
  ])('%s → %i', (input, expected) => {
    expect(parseUsdToCents(input)).toBe(expected);
  });

  it('no usa float: 0,1 + 0,2 no genera centavos fantasmas', () => {
    expect(parseUsdToCents('0,30')).toBe(30);
  });

  it.each(['', 'abc', '1,234', '1.000', '35,555', '-5'])('rechaza %j', (input) => {
    expect(parseUsdToCents(input)).toBeNull();
  });
});

describe('isAmbiguousAmount', () => {
  it('detecta montos como "1.000" que pueden ser mil o un dólar', () => {
    expect(isAmbiguousAmount('1.000')).toBe(true);
    expect(isAmbiguousAmount('1,234')).toBe(true);
    expect(isAmbiguousAmount('1.000,00')).toBe(false);
    expect(isAmbiguousAmount('35,50')).toBe(false);
  });
});

describe('formatUsd', () => {
  // Texto exacto, sin normalizar espacios: el servidor y cualquier navegador deben dar lo mismo,
  // o React falla al hidratar (pasó con los meses: Node decía "sept" y Safari "sep").
  it.each([
    [0, '$0,00'],
    [5, '$0,05'],
    [3500, '$35,00'],
    [123456, '$1.234,56'],
    [123456789, '$1.234.567,89'],
    [-3500, '-$35,00'],
  ])('%i centavos → %s', (cents, expected) => {
    expect(formatUsd(cents)).toBe(expected);
  });
});
