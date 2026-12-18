import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp, loginAs, OWNER, STAFF } from './support/app.js';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('inicia sesión y devuelve el perfil sin el hash de la contraseña', async () => {
    const response = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email: 'ADMIN@gymdevfest.test', password: OWNER.password })
      .expect(200);

    expect(response.body.accessToken).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({ role: 'OWNER', business: { name: 'Gym DevFest' } });
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
  });

  it('rechaza una contraseña incorrecta con el mismo mensaje que un correo inexistente', async () => {
    const wrongPassword = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email: OWNER.email, password: 'incorrecta' })
      .expect(401);
    const unknownEmail = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email: 'nadie@gymdevfest.test', password: 'incorrecta' })
      .expect(401);

    expect(wrongPassword.body.detail).toBe(unknownEmail.body.detail);
    expect(wrongPassword.headers['content-type']).toContain('application/problem+json');
  });

  it('valida el body con Problem Details', async () => {
    const response = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ email: 'no-es-correo' })
      .expect(400);

    expect(response.body).toMatchObject({ status: 400, errors: expect.any(Array) });
  });

  it('bloquea la cuenta después de 5 fallos, sin bloquear a las demás', async () => {
    const attempt = (email: string, password = 'x') =>
      request(app.getHttpServer()).post('/v1/auth/login').send({ email, password });
    for (let i = 0; i < 5; i++) {
      await attempt(OWNER.email).expect(401);
    }
    await attempt(OWNER.email, OWNER.password).expect(429);
    await attempt(STAFF.email, STAFF.password).expect(200);
  });

  it('GET /v1/auth/me exige sesión', async () => {
    await request(app.getHttpServer()).get('/v1/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', 'Bearer token-falso')
      .expect(401);
  });

  it('GET /v1/auth/me devuelve el usuario de la sesión', async () => {
    const token = await loginAs(app, OWNER);
    const response = await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body.email).toBe(OWNER.email);
  });
});
