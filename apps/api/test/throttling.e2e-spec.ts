import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from './support/app.js';

const KEY = 'clave-interna-solo-para-pruebas-e2e-de-32-caracteres';

/**
 * Auditoría del 17 dic: todo el tráfico del sitio llega desde la IP del servidor de Next.
 * Un atacante agotaba el límite del login y nadie más podía entrar. Ahora Next reenvía la IP
 * del navegador con una clave interna, y la API cuenta el límite por esa IP.
 */
describe('Límite de peticiones por navegador (e2e)', () => {
  let app: INestApplication<App>;
  const previousKey = process.env.INTERNAL_API_KEY;

  beforeAll(async () => {
    process.env.INTERNAL_API_KEY = KEY;
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    process.env.INTERNAL_API_KEY = previousKey;
  });

  const login = (headers: Record<string, string>) =>
    request(app.getHttpServer())
      .post('/v1/auth/login')
      .set(headers)
      .send({ email: `nadie-${Math.random()}@example.com`, password: 'incorrecta' });

  it('un atacante que agota el límite no bloquea el login de otra persona', async () => {
    const attacker = { 'X-Mensualia-Client-IP': '203.0.113.9', 'X-Mensualia-Internal-Key': KEY };
    const statuses: number[] = [];
    for (let i = 0; i < 305; i++) {
      statuses.push((await login(attacker)).status);
    }
    expect(statuses.filter((status) => status === 429).length).toBeGreaterThan(0);

    const someoneElse = { 'X-Mensualia-Client-IP': '198.51.100.20', 'X-Mensualia-Internal-Key': KEY };
    expect((await login(someoneElse)).status).toBe(401);
  }, 60_000);

  it('sin la clave interna, inventarse otra IP no sirve para saltarse el límite', async () => {
    const spoofed = (ip: string) => login({ 'X-Mensualia-Client-IP': ip });
    const statuses: number[] = [];
    for (let i = 0; i < 305; i++) {
      statuses.push((await spoofed(`192.0.2.${i % 250}`)).status);
    }
    expect(statuses.at(-1)).toBe(429);
  }, 60_000);
});
