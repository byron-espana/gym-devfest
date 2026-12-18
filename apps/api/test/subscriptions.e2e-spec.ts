import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { addMonths, todayIn } from '../src/modules/subscriptions/domain/calendar-date.js';
import { addDays } from '../src/modules/subscriptions/infrastructure/dates.js';
import { createTestApp, loginAs, OTHER_OWNER, OWNER, STAFF } from './support/app.js';

const GYM = '00000000-0000-4000-8000-000000000001';
let sequence = 0;

describe('Subscriptions (e2e)', () => {
  let app: INestApplication<App>;
  let owner: string;
  let staff: string;
  let other: string;
  let monthlyPlan: { id: string; priceCents: number };
  // Se calcula en cada prueba: la suite puede cruzar la medianoche de Ecuador.
  const today = () => todayIn('America/Guayaquil');

  const http = () => request(app.getHttpServer());
  const as = (token: string, call: request.Test) => call.set('Authorization', `Bearer ${token}`);

  async function newMember() {
    sequence += 1;
    const suffix = `${Date.now()}${sequence}`.slice(-8);
    const response = await as(staff, http().post('/v1/members'))
      .send({
        firstName: 'Socio',
        lastName: `Prueba ${sequence}`,
        documentType: 'PASSPORT',
        documentId: `S${suffix}`,
        phone: `+5939${suffix}`,
        email: `socio${suffix}@example.com`,
      })
      .expect(201);
    return response.body.id as string;
  }

  async function newSubscription() {
    const response = await as(staff, http().post('/v1/subscriptions'))
      .send({ memberId: await newMember(), planId: monthlyPlan.id })
      .expect(201);
    return response.body as { id: string; status: string };
  }

  const pay = (id: string, body: Record<string, unknown> = {}, key: string = randomUUID()) =>
    as(staff, http().post(`/v1/subscriptions/${id}/payments`))
      .set('Idempotency-Key', key)
      .send({ amountCents: monthlyPlan.priceCents, method: 'CASH', ...body });

  beforeAll(async () => {
    app = await createTestApp();
    owner = await loginAs(app, OWNER);
    staff = await loginAs(app, STAFF);
    other = await loginAs(app, OTHER_OWNER);
    const plans = await as(staff, http().get('/v1/plans?active=true')).expect(200);
    monthlyPlan = plans.body.find((plan: { intervalMonths: number }) => plan.intervalMonths === 1);
  });

  afterAll(async () => {
    await app.close();
  });

  it('una suscripción nueva queda pendiente de pago', async () => {
    const subscription = await newSubscription();
    expect(subscription.status).toBe('PENDING');
  });

  it('un socio no puede tener dos suscripciones abiertas', async () => {
    const memberId = await newMember();
    await as(staff, http().post('/v1/subscriptions')).send({ memberId, planId: monthlyPlan.id }).expect(201);
    await as(staff, http().post('/v1/subscriptions')).send({ memberId, planId: monthlyPlan.id }).expect(409);
  });

  it('el primer pago la activa hasta el mismo día del mes siguiente', async () => {
    const { id } = await newSubscription();
    const response = await pay(id).expect(201);

    expect(response.body.status).toBe('ACTIVE');
    expect(response.body.nextBillingDate).toBe(addMonths(today(), 1));
    expect(response.body.payments).toHaveLength(1);
    expect(response.body.payments[0]).toMatchObject({ method: 'CASH', registeredBy: 'Mateo Ordóñez' });
  });

  it('exige el header Idempotency-Key', async () => {
    const { id } = await newSubscription();
    await as(staff, http().post(`/v1/subscriptions/${id}/payments`))
      .send({ amountCents: monthlyPlan.priceCents, method: 'CASH' })
      .expect(400);
  });

  it('el mismo Idempotency-Key no cobra dos veces, ni en paralelo', async () => {
    const { id } = await newSubscription();
    const key = randomUUID();
    const responses = await Promise.all([pay(id, {}, key), pay(id, {}, key), pay(id, {}, key)]);

    for (const response of responses) {
      expect(response.status).toBe(201);
      expect(response.body.payments).toHaveLength(1);
    }
    const ids = new Set(responses.map((response) => response.body.payments[0].id));
    expect(ids.size).toBe(1);
  });

  it('la misma clave en otra suscripción se rechaza, en serie y en paralelo', async () => {
    const first = await newSubscription();
    const second = await newSubscription();
    const key = randomUUID();
    await pay(first.id, {}, key).expect(201);
    await pay(second.id, {}, key).expect(409);

    const third = await newSubscription();
    const fourth = await newSubscription();
    const raceKey = randomUUID();
    const statuses = (await Promise.all([pay(third.id, {}, raceKey), pay(fourth.id, {}, raceKey)]))
      .map((response) => response.status)
      .sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
  });

  it('la misma clave con otros datos de pago se rechaza', async () => {
    const { id } = await newSubscription();
    const key = randomUUID();
    await pay(id, {}, key).expect(201);
    await pay(id, { method: 'TRANSFER', reference: 'TRF-1' }, key).expect(422);
  });

  it('dos claves distintas el mismo día no adelantan la suscripción dos meses', async () => {
    const { id } = await newSubscription();
    const responses = await Promise.all([pay(id), pay(id)]);
    expect(responses.map((response) => response.status).sort((a, b) => a - b)).toEqual([201, 409]);

    const detail = await as(staff, http().get(`/v1/subscriptions/${id}`)).expect(200);
    expect(detail.body.payments).toHaveLength(1);
    expect(detail.body.nextBillingDate).toBe(addMonths(today(), 1));
  });

  it('valida la clave, la fecha y el comprobante de una transferencia', async () => {
    const { id } = await newSubscription();
    await pay(id, {}, 'corta').expect(400);
    await pay(id, { paidOn: '15/12/2026' }).expect(400);
    await pay(id, { paidOn: addDays(today(), -32) }).expect(400);
    await pay(id, { method: 'TRANSFER' }).expect(400);
    await pay(id, { method: 'TRANSFER', reference: 'TRF-99' }).expect(201);
  });

  it('rechaza un monto distinto al precio y fechas futuras', async () => {
    const { id } = await newSubscription();
    await pay(id, { amountCents: monthlyPlan.priceCents - 1 }).expect(409);
    await pay(id, { paidOn: addMonths(today(), 1) }).expect(400);
  });

  it('un pago de hace 31 días deja la suscripción vencida', async () => {
    const { id } = await newSubscription();
    const response = await pay(id, { paidOn: addDays(today(), -31) }).expect(201);
    expect(response.body.status).toBe('PAST_DUE');

    const pastDue = await as(staff, http().get('/v1/subscriptions?status=PAST_DUE&pageSize=50')).expect(200);
    expect(pastDue.body.items.map((item: { id: string }) => item.id)).toContain(id);

    // El detalle, la lista y el resumen usan la misma regla.
    const summary = await as(staff, http().get('/v1/dashboard/summary')).expect(200);
    expect(summary.body.pastDue).toBe(pastDue.body.total);
  });

  it('solo el dueño cancela, y una cancelada no acepta pagos', async () => {
    const { id } = await newSubscription();
    await as(staff, http().post(`/v1/subscriptions/${id}/cancel`)).expect(403);
    const canceled = await as(owner, http().post(`/v1/subscriptions/${id}/cancel`)).expect(201);

    expect(canceled.body).toMatchObject({ status: 'CANCELED', canceledOn: today(), endsOn: today() });
    await pay(id).expect(409);
  });

  it('cancelar con el mes pagado la deja al día hasta la fecha pagada, y se puede deshacer', async () => {
    const { id } = await newSubscription();
    await pay(id).expect(201);

    const canceled = await as(owner, http().post(`/v1/subscriptions/${id}/cancel`)).expect(201);
    expect(canceled.body).toMatchObject({ status: 'ACTIVE', endsOn: addMonths(today(), 1) });
    await pay(id).expect(409);

    await as(staff, http().post(`/v1/subscriptions/${id}/resume`)).expect(403);
    const resumed = await as(owner, http().post(`/v1/subscriptions/${id}/resume`)).expect(201);
    expect(resumed.body).toMatchObject({ status: 'ACTIVE', endsOn: null, canceledOn: null });
  });

  it('cuando llega el fin de la cancelación queda cancelada y el socio puede suscribirse otra vez', async () => {
    const memberId = await newMember();
    const created = await as(staff, http().post('/v1/subscriptions'))
      .send({ memberId, planId: monthlyPlan.id })
      .expect(201);
    const { id } = created.body;
    await pay(id).expect(201);
    await as(owner, http().post(`/v1/subscriptions/${id}/cancel`)).expect(201);

    // Simula que pasó el mes: el último día pagado fue ayer.
    const yesterday = new Date(`${addDays(today(), -1)}T00:00:00Z`);
    const prisma = app.get(PrismaService);
    await prisma.withTenant(GYM, (tx) =>
      tx.subscription.update({ where: { id }, data: { nextBillingDate: yesterday, endsOn: yesterday } }),
    );

    const detail = await as(staff, http().get(`/v1/subscriptions/${id}`)).expect(200);
    expect(detail.body.status).toBe('CANCELED');
    const canceledList = await as(staff, http().get(`/v1/subscriptions?status=CANCELED&memberId=${memberId}`)).expect(200);
    expect(canceledList.body.total).toBe(1);
    await as(owner, http().post(`/v1/subscriptions/${id}/resume`)).expect(409);

    await as(staff, http().post('/v1/subscriptions')).send({ memberId, planId: monthlyPlan.id }).expect(201);

    // La anterior quedó cancelada también en la base (pasa el CHECK de estados).
    const stored = await prisma.withTenant(GYM, (tx) =>
      tx.subscription.findUniqueOrThrow({ where: { id }, select: { status: true } }),
    );
    expect(stored.status).toBe('CANCELED');
  });

  it('cancelación diferida: contadores, lista, detalle y "por renovar" dicen lo mismo', async () => {
    const memberId = await newMember();
    const created = await as(staff, http().post('/v1/subscriptions'))
      .send({ memberId, planId: monthlyPlan.id })
      .expect(201);
    const { id } = created.body;
    await pay(id).expect(201);
    const prisma = app.get(PrismaService);
    const counts = async () => {
      const summary = await as(owner, http().get('/v1/dashboard/summary')).expect(200);
      const list = async (status: string) =>
        (await as(owner, http().get(`/v1/subscriptions?status=${status}&pageSize=50`)).expect(200)).body;
      return {
        summary: summary.body,
        active: (await list('ACTIVE')).total,
        pastDue: (await list('PAST_DUE')).total,
      };
    };

    // Vence mañana y está cancelada: sigue al día y no aparece en "por renovar".
    const tomorrow = new Date(`${addDays(today(), 1)}T00:00:00Z`);
    await as(owner, http().post(`/v1/subscriptions/${id}/cancel`)).expect(201);
    await prisma.withTenant(GYM, (tx) =>
      tx.subscription.update({ where: { id }, data: { nextBillingDate: tomorrow, endsOn: tomorrow } }),
    );
    let now = await counts();
    expect(now.summary.active).toBe(now.active);
    expect(now.summary.dueSoon.map((item: { id: string }) => item.id)).not.toContain(id);
    expect((await as(staff, http().get(`/v1/subscriptions/${id}`))).body.status).toBe('ACTIVE');
    await as(staff, http().post('/v1/subscriptions'))
      .send({ memberId, planId: monthlyPlan.id })
      .expect(409)
      .expect((response) => expect(response.body.detail).toMatch(/sigue al día hasta el .*Podrás suscribirlo desde el /));

    // Su último día ya pasó: cancelada, sin contar como al día ni como vencida.
    const yesterday = new Date(`${addDays(today(), -1)}T00:00:00Z`);
    await prisma.withTenant(GYM, (tx) =>
      tx.subscription.update({ where: { id }, data: { nextBillingDate: yesterday, endsOn: yesterday } }),
    );
    now = await counts();
    expect(now.summary.active).toBe(now.active);
    expect(now.summary.pastDue).toBe(now.pastDue);
    expect(now.summary.overdue.map((item: { id: string }) => item.id)).not.toContain(id);
    expect((await as(staff, http().get(`/v1/subscriptions/${id}`))).body.status).toBe('CANCELED');
  });

  it('la base rechaza una activa cuyo fin no coincide con su próximo cobro', async () => {
    const { id } = await newSubscription();
    await pay(id).expect(201);
    await as(owner, http().post(`/v1/subscriptions/${id}/cancel`)).expect(201);
    const prisma = app.get(PrismaService);
    await expect(
      prisma.withTenant(GYM, (tx) =>
        tx.subscription.update({ where: { id }, data: { endsOn: new Date(`${addDays(today(), 3)}T00:00:00Z`) } }),
      ),
    ).rejects.toThrow(/subscriptions_canceled_check/);
  });

  it('un negocio no ve, no cobra ni cancela suscripciones de otro', async () => {
    const before = await as(other, http().get('/v1/dashboard/summary')).expect(200);
    const { id } = await newSubscription();
    await as(other, http().get(`/v1/subscriptions/${id}`)).expect(404);
    await as(other, http().post(`/v1/subscriptions/${id}/cancel`)).expect(404);
    const after = await as(other, http().get('/v1/dashboard/summary')).expect(200);
    expect(after.body.pending).toBe(before.body.pending);
    await as(other, http().post(`/v1/subscriptions/${id}/payments`))
      .set('Idempotency-Key', randomUUID())
      .send({ amountCents: monthlyPlan.priceCents, method: 'CASH' })
      .expect(404);
  });

  it('otro negocio no puede suscribir con socios ni planes ajenos', async () => {
    const ownMember = await newMember();
    // Con el socio de este gimnasio y cualquier plan: el socio no existe para el otro negocio.
    await as(other, http().post('/v1/subscriptions'))
      .send({ memberId: ownMember, planId: monthlyPlan.id })
      .expect(404);
    // Con un socio propio del otro negocio y el plan de este gimnasio: el plan no existe para él.
    const otherMember = await as(other, http().post('/v1/members'))
      .send({
        firstName: 'Ajeno',
        lastName: 'Prueba',
        documentType: 'PASSPORT',
        documentId: `A${Date.now()}`.slice(0, 12),
        phone: `+5939${`${Date.now()}`.slice(-8)}`,
        email: `ajeno${Date.now()}@example.com`,
      })
      .expect(201);
    await as(other, http().post('/v1/subscriptions'))
      .send({ memberId: otherMember.body.id, planId: monthlyPlan.id })
      .expect(404);
  });

  it('no se suscribe a un plan desactivado', async () => {
    const plan = await as(owner, http().post('/v1/plans'))
      .send({ name: `Plan retirado ${Date.now()}`, description: 'Ya no se vende', priceCents: 3500, intervalMonths: 1 })
      .expect(201);
    await as(owner, http().patch(`/v1/plans/${plan.body.id}/status`)).send({ active: false }).expect(200);
    await as(staff, http().post('/v1/subscriptions'))
      .send({ memberId: await newMember(), planId: plan.body.id })
      .expect(409);
  });

  it('los pagos son inmutables: el rol de la API no puede modificarlos', async () => {
    const prisma = app.get(PrismaService);
    await expect(
      prisma.withTenant(GYM, (tx) => tx.$executeRaw`UPDATE payments SET amount_cents = 1`),
    ).rejects.toThrow(/permission denied/);
    await expect(
      prisma.withTenant(GYM, (tx) => tx.$executeRaw`DELETE FROM payments`),
    ).rejects.toThrow(/permission denied/);
  });

  it('el dueño ve los ingresos del negocio en el inicio', async () => {
    const response = await as(owner, http().get('/v1/dashboard/summary')).expect(200);

    expect(response.body).toMatchObject({ today: today(), active: expect.any(Number) });
    expect(response.body.revenue.thisMonthCents).toEqual(expect.any(Number));
    expect(response.body.revenue.byMonth).toHaveLength(6);
  });

  it('recepción ve la operación y su caja del día, pero no los ingresos', async () => {
    const { id } = await newSubscription();
    await pay(id).expect(201);
    const response = await as(staff, http().get('/v1/dashboard/summary')).expect(200);

    expect(response.body.revenue).toBeNull();
    expect(response.body.collectedToday.count).toBeGreaterThan(0);
    expect(response.body.paymentsToday).toContainEqual(
      expect.objectContaining({ subscriptionId: id, registeredBy: 'Mateo Ordóñez' }),
    );
  });
});
