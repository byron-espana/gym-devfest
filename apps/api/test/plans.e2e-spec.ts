import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp, loginAs, OTHER_OWNER, OWNER, STAFF } from './support/app.js';

describe('Plans (e2e)', () => {
  let app: INestApplication<App>;
  let ownerToken: string;
  let staffToken: string;
  let otherToken: string;

  const http = () => request(app.getHttpServer());
  const newPlan = (overrides: Record<string, unknown> = {}) => ({
    name: `Plan prueba ${Date.now()}`,
    description: 'Acceso ilimitado',
    priceCents: 3500,
    intervalMonths: 1,
    ...overrides,
  });

  beforeAll(async () => {
    app = await createTestApp();
    ownerToken = await loginAs(app, OWNER);
    staffToken = await loginAs(app, STAFF);
    otherToken = await loginAs(app, OTHER_OWNER);
  });

  afterAll(async () => {
    await app.close();
  });

  it('el dueño crea un plan y el sistema separa base e IVA en centavos', async () => {
    const response = await http()
      .post('/v1/plans')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(newPlan())
      .expect(201);

    expect(response.body).toMatchObject({
      priceCents: 3500,
      baseCents: 3043,
      vatCents: 457,
      vatRate: 15,
      active: true,
    });
  });

  it('recepción ve los planes pero no puede crearlos, editarlos ni desactivarlos', async () => {
    const created = await http()
      .post('/v1/plans')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(newPlan())
      .expect(201);
    const staff = (call: request.Test) => call.set('Authorization', `Bearer ${staffToken}`);

    await staff(http().get('/v1/plans')).expect(200);
    await staff(http().post('/v1/plans')).send(newPlan()).expect(403);
    await staff(http().put(`/v1/plans/${created.body.id}`)).send(newPlan()).expect(403);
    await staff(http().patch(`/v1/plans/${created.body.id}/status`)).send({ active: false }).expect(403);
  });

  it.each([
    [99, 400],
    [100, 201],
    [1_000_000, 201],
    [1_000_001, 400],
  ])('precio de %i centavos responde %i', async (priceCents, status) => {
    await http()
      .post('/v1/plans')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(newPlan({ name: `Límite ${priceCents} ${Date.now()}`, priceCents }))
      .expect(status);
  });

  it('rechaza precios con decimales (deben llegar en centavos) y frecuencias inválidas', async () => {
    const response = await http()
      .post('/v1/plans')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(newPlan({ priceCents: 35.5, intervalMonths: 2 }))
      .expect(400);

    expect(response.body.errors.join(' ')).toMatch(/centavos/);
    expect(response.body.errors.join(' ')).toMatch(/frecuencia/);
  });

  it('desactiva un plan y deja de aparecer entre los activos', async () => {
    const created = await http()
      .post('/v1/plans')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(newPlan())
      .expect(201);
    await http()
      .patch(`/v1/plans/${created.body.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ active: false })
      .expect(200);

    const active = await http()
      .get('/v1/plans?active=true')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(active.body.map((plan: { id: string }) => plan.id)).not.toContain(created.body.id);
  });

  it('responde 409 con un nombre repetido', async () => {
    const plan = newPlan();
    await http().post('/v1/plans').set('Authorization', `Bearer ${ownerToken}`).send(plan).expect(201);
    await http().post('/v1/plans').set('Authorization', `Bearer ${ownerToken}`).send(plan).expect(409);
  });

  it('un negocio no ve los planes de otro', async () => {
    const created = await http()
      .post('/v1/plans')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(newPlan())
      .expect(201);

    const list = await http().get('/v1/plans').set('Authorization', `Bearer ${otherToken}`).expect(200);
    expect(list.body.map((plan: { id: string }) => plan.id)).not.toContain(created.body.id);
    const other = (call: request.Test) => call.set('Authorization', `Bearer ${otherToken}`);
    await other(http().get(`/v1/plans/${created.body.id}`)).expect(404);
    await other(http().put(`/v1/plans/${created.body.id}`)).send(newPlan()).expect(404);
    await other(http().patch(`/v1/plans/${created.body.id}/status`)).send({ active: false }).expect(404);
  });
});
