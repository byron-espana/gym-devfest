import type { Request } from 'express';
import { CLIENT_IP_HEADER, INTERNAL_KEY_HEADER, trustedClientIp } from './client-ip.js';

const KEY = 'clave-interna-de-prueba-de-al-menos-32-caracteres';
const request = (headers: Record<string, string>) => ({ headers }) as unknown as Request;

describe('trustedClientIp', () => {
  it('acepta la IP que manda Next con la clave interna correcta', () => {
    const req = request({ [CLIENT_IP_HEADER]: '203.0.113.7', [INTERNAL_KEY_HEADER]: KEY });
    expect(trustedClientIp(req, KEY)).toBe('203.0.113.7');
  });

  it('ignora la IP si la clave falta o no coincide: nadie puede inventarse otra IP', () => {
    expect(trustedClientIp(request({ [CLIENT_IP_HEADER]: '203.0.113.7' }), KEY)).toBeNull();
    expect(
      trustedClientIp(request({ [CLIENT_IP_HEADER]: '203.0.113.7', [INTERNAL_KEY_HEADER]: 'otra' }), KEY),
    ).toBeNull();
  });

  it('ignora la cabecera si la API no tiene clave configurada', () => {
    const req = request({ [CLIENT_IP_HEADER]: '203.0.113.7', [INTERNAL_KEY_HEADER]: KEY });
    expect(trustedClientIp(req, undefined)).toBeNull();
  });

  it('rechaza valores que no son una IP', () => {
    const req = request({ [CLIENT_IP_HEADER]: 'cualquier-cosa', [INTERNAL_KEY_HEADER]: KEY });
    expect(trustedClientIp(req, KEY)).toBeNull();
  });
});
