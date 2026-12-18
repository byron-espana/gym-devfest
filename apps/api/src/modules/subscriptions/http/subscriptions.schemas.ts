import { z } from 'zod';
import { isCalendarDate } from '../domain/calendar-date.js';

export const STATUSES = ['PENDING', 'ACTIVE', 'PAST_DUE', 'CANCELED'] as const;
export type StatusFilter = (typeof STATUSES)[number];

export const listSubscriptionsSchema = z.object({
  status: z.enum(STATUSES).optional(),
  memberId: z.uuid().optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
export type ListSubscriptionsQuery = z.infer<typeof listSubscriptionsSchema>;

export const createSubscriptionSchema = z.object({
  memberId: z.uuid('Elige un socio'),
  planId: z.uuid('Elige un plan'),
});
export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;

/** Pago registrado a mano en recepción: efectivo o transferencia. */
export const registerPaymentSchema = z
  .object({
    amountCents: z.number().int().positive(),
    method: z.enum(['CASH', 'TRANSFER']),
    reference: z.string().trim().max(100).optional().default(''),
    paidOn: z
      .string()
      .refine(isCalendarDate, 'La fecha debe tener el formato AAAA-MM-DD')
      .optional(),
  })
  .refine((payment) => payment.method !== 'TRANSFER' || payment.reference.length > 0, {
    path: ['reference'],
    message: 'Una transferencia necesita el número de comprobante para conciliarla',
  });
export type RegisterPaymentInput = z.infer<typeof registerPaymentSchema>;

/** Header Idempotency-Key: obligatorio en todo POST que registra un cobro (ADR-0002, regla 4). */
export const idempotencyKeySchema = z
  .string({ error: 'Falta el header Idempotency-Key' })
  .regex(/^[A-Za-z0-9_-]{8,100}$/, 'El header Idempotency-Key no es válido');
