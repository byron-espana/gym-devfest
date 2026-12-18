import { INestApplication } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/database/prisma.service.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { createTestApp } from './support/app.js';

// IDs de la semilla (prisma/seed.ts).
const GYM = '00000000-0000-4000-8000-000000000001';
const ACADEMY = '00000000-0000-4000-8000-000000000002';

/**
 * Prueba el Row Level Security como única barrera: sin los filtros por
 * businessId que ponen los services. Si alguien olvida un filtro, esto protege.
 */
describe('Aislamiento entre negocios con RLS (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('una consulta sin filtro solo devuelve datos del negocio fijado', async () => {
    const members = await prisma.forTenant(GYM).member.findMany({ select: { businessId: true } });
    expect(members.length).toBeGreaterThan(0);
    expect(new Set(members.map((member) => member.businessId))).toEqual(new Set([GYM]));

    const users = await prisma.forTenant(GYM).user.findMany({ select: { businessId: true } });
    expect(users.every((user) => user.businessId === GYM)).toBe(true);
  });

  it('no deja escribir un socio en otro negocio (WITH CHECK)', async () => {
    await expect(
      prisma.forTenant(GYM).member.create({
        data: {
          businessId: ACADEMY,
          firstName: 'Intruso',
          lastName: 'Prueba',
          documentType: 'PASSPORT',
          documentId: `X${Date.now()}`,
          phone: `+5939${String(Date.now()).slice(-8)}`,
          email: 'intruso@example.com',
        },
      }),
    ).rejects.toThrow();
  });

  it('en una conexión reutilizada, una consulta sin negocio no ve nada (y no falla)', async () => {
    const client = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL!, max: 1 }),
    });
    try {
      // Con un pool de 1 conexión, la segunda consulta reutiliza la conexión de la primera.
      await client.$transaction([
        client.$executeRaw`SELECT set_config('app.business_id', ${GYM}, TRUE)`,
        client.member.count(),
      ]);
      expect(await client.member.count()).toBe(0);
      expect(await client.user.count()).toBe(0);
    } finally {
      await client.$disconnect();
    }
  });

  it('toda tabla con business_id tiene RLS activado', async () => {
    const tables = await prisma.$queryRaw<{ table: string; rls: boolean }[]>`
      SELECT c.relname AS "table", c.relrowsecurity AS rls
      FROM pg_class c
      JOIN information_schema.columns col
        ON col.table_name = c.relname AND col.column_name IN ('business_id')
      WHERE c.relkind = 'r' AND col.table_schema = 'public'`;
    expect(tables.length).toBeGreaterThan(0);
    expect(tables.filter((table) => !table.rls)).toEqual([]);
  });
});
