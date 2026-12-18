import { isValidCedula, isValidPassport } from './document.js';

describe('isValidCedula', () => {
  it.each(['0122601818', '0109139097', '0142199355'])('acepta %s', (cedula) => {
    expect(isValidCedula(cedula)).toBe(true);
  });

  it('rechaza un dígito verificador incorrecto', () => {
    expect(isValidCedula('0122601819')).toBe(false);
  });

  it('rechaza una provincia inexistente', () => {
    expect(isValidCedula('2522601818')).toBe(false);
    expect(isValidCedula('0022601818')).toBe(false);
  });

  it('rechaza un tercer dígito de 6 o más (no es persona natural)', () => {
    expect(isValidCedula('0162601818')).toBe(false);
  });

  it('rechaza longitudes y caracteres inválidos', () => {
    expect(isValidCedula('012260181')).toBe(false);
    expect(isValidCedula('01226018180')).toBe(false);
    expect(isValidCedula('01226O1818')).toBe(false);
  });
});

describe('isValidPassport', () => {
  it('acepta letras mayúsculas y números', () => {
    expect(isValidPassport('AB123456')).toBe(true);
  });

  it('rechaza textos muy cortos o con símbolos', () => {
    expect(isValidPassport('A12')).toBe(false);
    expect(isValidPassport('AB-12345')).toBe(false);
  });
});
