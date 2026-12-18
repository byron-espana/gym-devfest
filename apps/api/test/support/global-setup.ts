import { execSync } from 'node:child_process';
import { config } from 'dotenv';

/** Antes de las pruebas e2e: migra y carga la semilla en la base de pruebas. */
export default function setup() {
  const env = { ...process.env, ...config({ path: '.env.test', quiet: true }).parsed };
  execSync('npx prisma migrate deploy', { env, stdio: 'ignore' });
  execSync('npx prisma db seed', { env, stdio: 'ignore' });
}
