import { hashPassword, verifyPassword } from './password.js';

describe('password', () => {
  it('acepta la contraseña correcta', async () => {
    const hash = await hashPassword('clave-segura');
    expect(await verifyPassword('clave-segura', hash)).toBe(true);
  });

  it('rechaza una contraseña incorrecta', async () => {
    const hash = await hashPassword('clave-segura');
    expect(await verifyPassword('otra-clave', hash)).toBe(false);
  });

  it('no guarda la contraseña en texto plano y usa sal distinta cada vez', async () => {
    const first = await hashPassword('clave-segura');
    const second = await hashPassword('clave-segura');
    expect(first).not.toContain('clave-segura');
    expect(first).not.toBe(second);
  });

  it('rechaza un hash con formato desconocido', async () => {
    expect(await verifyPassword('clave', 'md5$abc')).toBe(false);
  });
});
