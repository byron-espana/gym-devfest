import { INestApplication } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { createTestApp, loginAs, OTHER_OWNER, STAFF } from './support/app.js';

/** Celular único por corrida para no chocar con datos de corridas anteriores. */
const uniquePhone = () => `+5939${String(Date.now()).slice(-8)}`;

describe('Members (e2e)', () => {
  let app: INestApplication<App>;
  let staffToken: string;
  let otherToken: string;

  const http = () => request(app.getHttpServer());
  const newMember = (overrides: Record<string, unknown> = {}) => ({
    firstName: 'Paula',
    lastName: 'Prueba',
    documentType: 'PASSPORT',
    documentId: `P${Date.now()}`.slice(0, 20),
    phone: uniquePhone(),
    email: 'paula.prueba@example.com',
    ...overrides,
  });

  beforeAll(async () => {
    app = await createTestApp();
    staffToken = await loginAs(app, STAFF);
    otherToken = await loginAs(app, OTHER_OWNER);
  });

  afterAll(async () => {
    await app.close();
  });

  it('recepción crea un socio y normaliza el WhatsApp', async () => {
    const response = await http()
      .post('/v1/members')
      .set('Authorization', `Bearer ${staffToken}`)
      .send(newMember({ phone: '099 000 0999'.replace('0999', String(Date.now()).slice(-4)) }))
      .expect(201);

    expect(response.body.phone).toMatch(/^\+5939\d{8}$/);
    expect(response.body).not.toHaveProperty('businessId');
  });

  it('rechaza una cédula con dígito verificador inválido', async () => {
    const response = await http()
      .post('/v1/members')
      .set('Authorization', `Bearer ${staffToken}`)
      .send(newMember({ documentType: 'CEDULA', documentId: '0122601819' }))
      .expect(400);

    expect(response.body.errors.join(' ')).toContain('documento');
  });

  it('responde 409 si el WhatsApp ya existe en el negocio', async () => {
    const member = newMember();
    await http().post('/v1/members').set('Authorization', `Bearer ${staffToken}`).send(member).expect(201);
    const response = await http()
      .post('/v1/members')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ ...member, documentId: `Q${Date.now()}` })
      .expect(409);

    expect(response.body.detail).toContain('WhatsApp');
  });

  it('busca por nombre y pagina', async () => {
    const response = await http()
      .get('/v1/members?search=camila&pageSize=5')
      .set('Authorization', `Bearer ${staffToken}`)
      .expect(200);

    expect(response.body).toMatchObject({ page: 1, pageSize: 5 });
    expect(response.body.items[0].firstName).toBe('Camila');
  });

  it('encuentra al socio aunque el WhatsApp se escriba como 09...', async () => {
    const response = await http()
      .get(`/v1/members?search=${encodeURIComponent('099 000 0101')}`)
      .set('Authorization', `Bearer ${staffToken}`)
      .expect(200);

    expect(response.body.items.map((member: { phone: string }) => member.phone)).toContain(
      '+593990000101',
    );
  });

  it('un negocio no ve ni puede leer los socios de otro', async () => {
    const created = await http()
      .post('/v1/members')
      .set('Authorization', `Bearer ${staffToken}`)
      .send(newMember())
      .expect(201);

    const list = await http()
      .get(`/v1/members?search=${encodeURIComponent(created.body.phone)}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(200);
    expect(list.body.total).toBe(0);

    await http()
      .get(`/v1/members/${created.body.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(404);
    await http()
      .put(`/v1/members/${created.body.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send(newMember())
      .expect(404);
  });

  it('RLS: el rol de la API no ve socios si no fija el negocio', async () => {
    const prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
    });
    try {
      expect(await prisma.member.count()).toBe(0);
    } finally {
      await prisma.$disconnect();
    }
  });

  it('exige sesión', async () => {
    await http().get('/v1/members').expect(401);
  });
});
