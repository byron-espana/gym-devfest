import { z } from 'zod';

/** Cada cuántos meses se cobra: mensual, trimestral, semestral o anual. */
export const INTERVAL_MONTHS = [1, 3, 6, 12] as const;

export const planSchema = z.object({
  name: z.string().trim().min(1, 'Es obligatorio').max(60),
  description: z.string().trim().max(200).optional().default(''),
  /** Precio final con IVA, en centavos. */
  priceCents: z
    .number('El precio debe ser un número')
    .int('El precio debe estar en centavos')
    .min(100, 'El precio mínimo es $1,00')
    .max(10_000_00, 'El precio máximo es $10.000,00'),
  intervalMonths: z
    .number()
    .refine((value) => (INTERVAL_MONTHS as readonly number[]).includes(value), {
      message: 'La frecuencia debe ser 1, 3, 6 o 12 meses',
    }),
});

export type PlanInput = z.infer<typeof planSchema>;

export const planStatusSchema = z.object({ active: z.boolean() });
