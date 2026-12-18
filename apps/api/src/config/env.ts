import { z } from 'zod';

/** Variables de entorno obligatorias. Si falta alguna, la API no arranca. */
const envSchema = z.object({
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
  PORT: z.coerce.number().int().default(3000),
  /** Clave compartida con el servidor de Next.js para reenviar la IP del navegador. Opcional. */
  INTERNAL_API_KEY: z.string().min(32, 'INTERNAL_API_KEY debe tener al menos 32 caracteres').optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    throw new Error(`Configuración inválida:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
