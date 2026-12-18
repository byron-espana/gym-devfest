import { z } from 'zod';
import { isValidCedula, isValidPassport } from './domain/document.js';
import { ECUADOR_MOBILE, normalizeEcuadorPhone } from './domain/phone.js';

const name = z.string().trim().min(1, 'Es obligatorio').max(80);

export const memberSchema = z
  .object({
    firstName: name,
    lastName: name,
    documentType: z.enum(['CEDULA', 'PASSPORT']).default('CEDULA'),
    documentId: z.string().trim().toUpperCase().max(20),
    phone: z
      .string()
      .transform(normalizeEcuadorPhone)
      .pipe(z.string().regex(ECUADOR_MOBILE, 'El WhatsApp debe ser un celular de Ecuador, por ejemplo 99 123 4567')),
    email: z
      .email('El correo no es válido')
      .max(254)
      .transform((email) => email.toLowerCase()),
  })
  .refine(
    ({ documentType, documentId }) =>
      documentType === 'CEDULA' ? isValidCedula(documentId) : isValidPassport(documentId),
    { path: ['documentId'], message: 'El documento no es válido' },
  );

export type MemberInput = z.infer<typeof memberSchema>;

export const listMembersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListMembersQuery = z.infer<typeof listMembersSchema>;
