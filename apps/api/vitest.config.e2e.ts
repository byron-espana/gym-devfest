import { randomBytes } from 'node:crypto';
import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Contraseña de los usuarios de prueba: aleatoria en cada corrida, nunca en el repo.
process.env.SEED_PASSWORD ??= randomBytes(16).toString('hex');

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Base de datos propia de las pruebas (.env.test), migrada y con semilla en globalSetup.
    env: config({ path: '.env.test', quiet: true }).parsed,
    globalSetup: ['./test/support/global-setup.ts'],
    // Comparten la misma base de datos: corren en serie.
    fileParallelism: false,
  },
});
