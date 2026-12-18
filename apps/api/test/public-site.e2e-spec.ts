import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp, loginAs, OTHER_OWNER, OWNER } from './support/app.js';

describe('Sitio público (e2e)', () => {
  let app: INestApplication<App>;
  let ownerToken: string;
  let otherToken: string;

  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    ownerToken = await loginAs(app, OWNER);
    otherToken = await loginAs(app, OTHER_OWNER);
  });

  afterAll(async () => {
    await app.close();
  });

  it('sin sesión muestra el nombre del negocio y sus planes activos, sin datos internos', async () => {
    const response = await http().get('/v1/public/businesses/gym-devfest/plans').expect(200);

    expect(response.body.business).toEqual({ name: 'Gym DevFest' });
    expect(response.body.plans.length).toBeGreaterThan(0);
    for (const plan of response.body.plans) {
      expect(Object.keys(plan).sort()).toEqual(['description', 'id', 'intervalMonths', 'name', 'priceCents']);
    }
    expect(response.headers['cache-control']).toBe('public, max-age=60');
  });

  it('no muestra los planes desactivados', async () => {
    const created = await http()
      .post('/v1/plans')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: `Plan oculto ${Date.now()}`, description: '', priceCents: 5000, intervalMonths: 1 })
      .expect(201);

    const before = await http().get('/v1/public/businesses/gym-devfest/plans').expect(200);
    expect(before.body.plans.map((plan: { id: string }) => plan.id)).toContain(created.body.id);

    await http()
      .patch(`/v1/plans/${created.body.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ active: false })
      .expect(200);

    const after = await http().get('/v1/public/businesses/gym-devfest/plans').expect(200);
    expect(after.body.plans.map((plan: { id: string }) => plan.id)).not.toContain(created.body.id);
  });

  it('cada negocio muestra solo sus planes', async () => {
    const created = await http()
      .post('/v1/plans')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ name: `Curso intensivo ${Date.now()}`, description: '', priceCents: 6000, intervalMonths: 1 })
      .expect(201);

    const gym = await http().get('/v1/public/businesses/gym-devfest/plans').expect(200);
    const academy = await http().get('/v1/public/businesses/academia-demo/plans').expect(200);

    expect(academy.body.business).toEqual({ name: 'Academia Demo' });
    expect(academy.body.plans.map((plan: { id: string }) => plan.id)).toContain(created.body.id);
    expect(gym.body.plans.map((plan: { id: string }) => plan.id)).not.toContain(created.body.id);
  });

  it('un slug que no existe o con formato inválido da 404', async () => {
    await http().get('/v1/public/businesses/no-existe/plans').expect(404);
    await http().get('/v1/public/businesses/Gym%20DevFest/plans').expect(404);
    await http().get(`/v1/public/businesses/${'a'.repeat(61)}/plans`).expect(404);
  });

  it('sigue sin dar acceso a las rutas privadas', async () => {
    await http().get('/v1/plans').expect(401);
  });
});
