import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/app.setup.js';

/** Usuarios de la semilla (prisma/seed.ts). Las pruebas e2e necesitan la base migrada y con semilla. */
export const OWNER = { email: 'admin@gymdevfest.test', password: process.env.SEED_PASSWORD ?? '' };
export const STAFF = { email: 'seller@gymdevfest.test', password: OWNER.password };
/** Dueña de otro negocio: para probar el aislamiento entre negocios. */
export const OTHER_OWNER = { email: 'admin@academiademo.test', password: OWNER.password };

export async function createTestApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = setupApp(moduleRef.createNestApplication());
  await app.init();
  return app as INestApplication<App>;
}

export async function loginAs(app: INestApplication<App>, user: typeof OWNER): Promise<string> {
  const response = await request(app.getHttpServer()).post('/v1/auth/login').send(user).expect(200);
  return response.body.accessToken as string;
}
